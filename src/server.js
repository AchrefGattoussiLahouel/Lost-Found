import "dotenv/config";
import app from "./app.js";
import connectDB from "./config/db.js";
import { startJobs, stopJobs } from "./jobs/index.js";
import { connectRabbitMQ } from "./queue/rabbitmq.connection.js";

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await connectDB();
    startJobs();                       
    await connectRabbitMQ();

    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Failed to start server:", error.message);
    process.exit(1);
  }
};

process.on("SIGINT", () => { stopJobs(); process.exit(0); });

startServer();
