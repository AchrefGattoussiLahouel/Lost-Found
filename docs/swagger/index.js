import components from "./components.js";
import auth from "./paths/auth.js";
import users from "./paths/users.js";
import posts from "./paths/posts.js";
import reports from "./paths/reports.js";
import moderation from "./paths/moderation.js";
import search from "./paths/search.js";
import matches from "./paths/matches.js";
import notifications from "./paths/notifications.js";
import statistics from "./paths/statistics.js";
const paths = {
  ...auth,
  ...users,
  ...posts,
  ...reports,
  ...moderation,
  ...search,
  ...matches,
  ...notifications,
  ...statistics,
};
const METHODS = ["get", "post", "put", "patch", "delete"];

for (const item of Object.values(paths)) {
  for (const method of METHODS) {
    const op = item[method];
    if (!op) continue;

    op.responses ??= {};

    if (op.security) {
      op.responses[401] ??= { $ref: "#/components/responses/Unauthorized" };
      const roleRestricted = /\((ADMIN|PERSONNEL)/.test(op.summary ?? "");
      if (!roleRestricted && !op["x-keep-403"]) delete op.responses[403];
    }

    if (op.requestBody || op.parameters?.length) {
      op.responses[422] ??= { $ref: "#/components/responses/Validation" };
    }
  }
}

export default {
  openapi: "3.0.3",
  info: {
    title: "Lost & Found API",
    version: "1.0.0",
    description: "REST API for the Lost & Found platform.",
  },
  servers: [{ url: "/" }],
  tags: [
    {
      name: "Auth",
      description: "Registration, login, email verification, password reset",
    },
    {
      name: "Users",
      description: "Account management, personnel and moderation",
    },
    { name: "Posts", description: "Lost and found declarations" },
    { name: "Search", description: "Search, autocomplete, itinerary" },
    { name: "Matches", description: "Automatic match tickets" },
    { name: "Restitution", description: "Meeting, deposit and hand-over flow" },
    { name: "Reports", description: "Post reports and their processing" },
    { name: "Moderation", description: "Admin actions on posts and users" },
    { name: "Notifications", description: "In-app notifications" },
    { name: "Statistics", description: "Dashboards and analytics (admin and staff)" },
  ],
  paths,
  components,
};
