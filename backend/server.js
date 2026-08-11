const app = require("./app");
const { initializeSocket } = require("./socket");

const server = app.listen(process.env.SERVER_PORT || 5000, () => {
    console.log(`Server running on port ${process.env.SERVER_PORT}`);
});

initializeSocket(server);
