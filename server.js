const express = require("express");
const app = express();
const http = require("http");
const socketIO = require("socket.io");
const qrcode = require("qrcode-terminal");
const os = require("os");
const path = require("path");

app.use(express.static(path.join(__dirname, "public")));

const {
    mouse,
    keyboard,
    Button,
    Key,
    Point,
    Direction,
} = require("@nut-tree-fork/nut-js");

mouse.config.mouseSpeed = 80;

const server = http.createServer(app);
const io = socketIO(server);

const port = 3000;

function getLocalIP() {
    const interfaces = os.networkInterfaces();
    
    for (const name in interfaces) {

        for (const net of interfaces[name]) {

            if (net.family === "IPv4" && !net.internal) {
                return net.address;
            }
        }
    }
    return "localhost";
}

const ip = getLocalIP();
const url = `http://${ip}:${port}`;
 qrcode.generate(url, { small: true });





console.log(`Scan QR or open in phone browser: ${url}`);

const SCALE_FACTOR = 2;

io.on("connection", (socket) => {
    console.log("📱 Phone Connected");

    socket.on("touchpad", async ({ dx, dy }) => {
        const pos = await mouse.getPosition();
        const newPos = new Point(pos.x + dx * SCALE_FACTOR, pos.y + dy * SCALE_FACTOR);
        await mouse.move(newPos);
    });

    socket.on("click", async () => {
        await mouse.click(Button.LEFT);
    });

    socket.on("keyboard", async (text) => {
        await keyboard.type(text);
    });

    socket.on("moveTo", async (message) => {
        try {
            const data = JSON.parse(message);
            const pos = new Point(data.x, data.y);
            await mouse.setPosition(pos);
        } catch (err) {
            console.error("Invalid moveTo message:", err);
        }
    });

    socket.on("scroll", async ({ dy }) => {
    try {
        await mouse.scroll(dy > 0 ? Direction.DOWN : Direction.UP, Math.abs(dy));
    } catch (err) {
        console.error("Scroll error:", err);
    }
});

    socket.on("disconnect", () => {
        console.log("📴 Phone disconnected");
    });
});

server.listen(port, () => {
    console.log(`🚀 Server running on http://localhost:${port}`);
});
