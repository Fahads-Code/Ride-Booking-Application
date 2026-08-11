const dotenv = require("dotenv");
dotenv.config(); // yahan pr ham dotenv ko use kar rahain hain taake env file se values le sakain
const cors = require("cors");
const express = require("express");
const dbConnection = require("./config/database");
const cookieParser = require("cookie-parser");
const mapRoutes = require('./routes/maps.routes')
const rideRoutes = require('./routes/ride.routes');

const app = express();
const userRoute = require("./routes/user.route");
const captianRoute = require("./routes/captian.route");

app.use(express.json());
app.use(express.urlencoded({extended: true}));
app.use(cookieParser());
app.use(cors());
app.use(cors({ origin: process.env.FRONTEND_URL, credentials: true }));

app.use("/users", userRoute);
app.use("/captian", captianRoute);
app.use("/map", mapRoutes);
app.use("/rides", rideRoutes);
app.get("/", (req,res)=>{
    res.send("Server is running");
})

module.exports = app;

