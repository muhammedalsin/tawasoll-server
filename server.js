const express = require("express");
const connectDB = require("./config/db");
const cors = require("cors")


const app = express();
app.use(express.json())
app.use(cors())


const PORT = process.env.PORT || 4000;


app.use("/api/users", require("./routes/users"))
app.use("/api/profiles", require("./routes/profiles"))
app.use("/api/posts", require("./routes/posts"))

connectDB();

// app.use(express.static(__dirname + "/public"));
app.use('/images', express.static('public/images'));
// app.use("/images", express.static("public/images"));


app.get("/", (req, res) => {
  res.send("Hello World!");
});

app.listen(PORT, () => {
  console.log(`Server is running on port http://localhost:${PORT}`);
});
