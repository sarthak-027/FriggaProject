const express = require("express");

const app = express();
const port = process.env.PORT || 5000;

app.use(express.json());

app.get("/", (req, res) => {
  res.json({ message: "DeployLog API" });
});

app.listen(port, () => {
  console.log(`DeployLog API listening on port ${port}`);
});
