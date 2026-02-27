const express = require("express");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json());

const pelangganRoutes = require("./routes/pelangganRoutes");
const pengirimanRoutes = require("./routes/pengirimanRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");

app.use("/api", pelangganRoutes);
app.use("/api", pengirimanRoutes);
app.use("/api", dashboardRoutes);


app.listen(3000, () => {
    console.log("Server jalan di http://localhost:3000");
});