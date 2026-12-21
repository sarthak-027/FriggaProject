process.env.JWT_SECRET = "test-jwt-secret-that-is-at-least-32-bytes-long";

const mongoose = require("mongoose");
const request = require("supertest");
const { MongoMemoryServer } = require("mongodb-memory-server");
const app = require("../server");
const User = require("../models/User");
const Service = require("../models/Service");
const Deployment = require("../models/Deployment");

let mongoServer;
let token;
let serviceId;

async function registerAndCreateService() {
  const credentials = {
    email: "developer@example.com",
    password: "secure-password",
  };
  const authResponse = await request(app)
    .post("/api/auth/register")
    .send(credentials);

  token = authResponse.body.data.token;

  const serviceResponse = await request(app)
    .post("/api/services")
    .set("Authorization", `Bearer ${token}`)
    .send({ name: "API" });

  serviceId = serviceResponse.body.data.service._id;
}

async function createDeployment(values = {}) {
  return request(app)
    .post("/api/deployments")
    .set("Authorization", `Bearer ${token}`)
    .send({
      service: serviceId,
      version: "1.2.0",
      environment: "prod",
      status: "success",
      ...values,
    });
}

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
  await Promise.all([User.init(), Service.init(), Deployment.init()]);
});

beforeEach(async () => {
  await Promise.all([
    User.deleteMany({}),
    Service.deleteMany({}),
    Deployment.deleteMany({}),
  ]);
  await registerAndCreateService();
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

describe("authentication", () => {
  test("registers and logs in without returning a password hash", async () => {
    const registration = await request(app)
      .post("/api/auth/register")
      .send({ email: "another@example.com", password: "secure-password" });

    expect(registration.status).toBe(201);
    expect(registration.body.success).toBe(true);
    expect(registration.body.data.token).toBeTruthy();
    expect(registration.body.data.user.passwordHash).toBeUndefined();

    const login = await request(app)
      .post("/api/auth/login")
      .send({ email: "another@example.com", password: "secure-password" });

    expect(login.status).toBe(200);
    expect(login.body.data.token).toBeTruthy();
  });

  test("rejects bad credentials and unauthenticated protected requests", async () => {
    const login = await request(app)
      .post("/api/auth/login")
      .send({ email: "developer@example.com", password: "wrong-password" });

    const protectedResponse = await request(app).get("/api/auth/me");

    expect(login.status).toBe(401);
    expect(login.body).toEqual({
      success: false,
      message: "Invalid email or password",
    });
    expect(protectedResponse.status).toBe(401);
    expect(protectedResponse.body.success).toBe(false);
  });
});

describe("deployment validation and duplicates", () => {
  test.each([
    [{ version: "1.2" }, "Version must be stable semver"],
    [{ environment: "production" }, "Environment must be dev, staging, or prod"],
    [{ status: "pending" }, "Status must be success, failed, or rolled_back"],
    [{ version: "" }, "Service, version, environment, and status are required"],
  ])("rejects invalid deployment input", async (values, message) => {
    const response = await createDeployment(values);

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ success: false, message });
  });

  test("rejects duplicate version for the same service and environment", async () => {
    const first = await createDeployment();
    const duplicate = await createDeployment();

    expect(first.status).toBe(201);
    expect(duplicate.status).toBe(409);
    expect(duplicate.body).toEqual({
      success: false,
      message: "Version is already deployed to this service and environment",
    });
  });
});

describe("deployment stats", () => {
  test("returns totals, failure rate, and the latest deployment per environment", async () => {
    await createDeployment({ version: "1.2.0", environment: "prod", status: "failed" });
    await createDeployment({
      version: "1.2.1",
      environment: "staging",
      status: "success",
    });
    await createDeployment({
      version: "1.2.2",
      environment: "dev",
      status: "rolled_back",
    });

    const response = await request(app)
      .get("/api/deployments/stats")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({
      totalDeployments: 3,
      successCount: 1,
      failedCount: 1,
      failureRate: 33.33,
    });
    expect(response.body.data.lastDeploymentByEnvironment).toHaveLength(3);
    expect(
      response.body.data.lastDeploymentByEnvironment.map(
        (entry) => entry.environment,
      ),
    ).toEqual(expect.arrayContaining(["dev", "staging", "prod"]));
  });
});
