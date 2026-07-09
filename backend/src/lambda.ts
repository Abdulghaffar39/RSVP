import serverlessHttp from "serverless-http";
import { app } from "./app";

export const handler = serverlessHttp(app, {
    request: function (request: any, event: any) {
        if (event.body) {
            try {
                // Agar body string hai toh use express ke liye object banao
                request.body = typeof event.body === "string" ? JSON.parse(event.body) : event.body;
            } catch (e) {
                request.body = event.body;
            }
        }
        return request;
    }
});