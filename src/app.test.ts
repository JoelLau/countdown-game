import { describe, it, expect, beforeEach } from "vitest";
import request from "supertest";
import app, { resetGame } from "./app";

describe("Countdown API", () => {
  describe("GET /livez", () => {
    it("should return healthy status", async () => {
      const res = await request(app).get("/livez");
      expect(res.status).toBe(200);
      expect(res.body).toEqual({ status: "healthy" });
    });
  });

  describe("GET /readyz", () => {
    it("should return healthy status", async () => {
      const res = await request(app).get("/readyz");
      expect(res.status).toBe(200);
      expect(res.body).toEqual({ status: "healthy" });
    });
  });

  describe("POST /api/v1/clicks", () => {
    beforeEach(() => {
      resetGame();
    });

    it("should accept valid click event and return ok status with counter", async () => {
      const res = await request(app).post("/api/v1/clicks").send({
        browserId: "browser-1",
        displayName: "User A",
      });
      expect(res.status).toBe(200);
      expect(res.body.status).toBe("ok");
      expect(res.body.counter).toBeLessThan(10);
    });

    it("should reject missing browserId", async () => {
      const res = await request(app).post("/api/v1/clicks").send({
        displayName: "User A",
      });
      expect(res.status).toBe(400);
      expect(res.body.error).toContain("invalid browser id");
    });

    it("should reject missing displayName", async () => {
      const res = await request(app).post("/api/v1/clicks").send({
        browserId: "browser-1",
      });
      expect(res.status).toBe(400);
      expect(res.body.error).toContain("invalid display name");
    });

    it("should return won status when counter reaches 0", async () => {
      // Make 10 clicks to reach counter = 0
      for (let i = 0; i < 9; i++) {
        await request(app).post("/api/v1/clicks").send({
          browserId: `browser-${i}`,
          displayName: `User ${i}`,
        });
      }

      // 10th click should trigger the win
      const res = await request(app).post("/api/v1/clicks").send({
        browserId: "browser-9",
        displayName: "User 9",
      });
      expect(res.status).toBe(200);
      expect(res.body.status).toBe("won");
      expect(res.body.winner).toBeDefined();
      expect(res.body.winner.browserId).toBe("browser-9");
      expect(res.body.winner.displayName).toBe("User 9");
    });

    it("should continue accepting clicks after game is won", async () => {
      // Make 10 clicks to reach counter = 0
      for (let i = 0; i < 9; i++) {
        await request(app).post("/api/v1/clicks").send({
          browserId: `browser-${i}`,
          displayName: `User ${i}`,
        });
      }

      // 10th click triggers the win
      const winRes = await request(app).post("/api/v1/clicks").send({
        browserId: "browser-9",
        displayName: "User 9",
      });
      expect(winRes.body.status).toBe("won");
      expect(winRes.body.winner.browserId).toBe("browser-9");

      // Next click should still be accepted and return ok status with counter = 0
      const res = await request(app).post("/api/v1/clicks").send({
        browserId: "browser-after-win",
        displayName: "After Win",
      });
      expect(res.status).toBe(200);
      expect(res.body.status).toBe("ok");
      expect(res.body.counter).toBe(0);
      expect(res.body.winner).toBeDefined();
      expect(res.body.winner.browserId).toBe("browser-9");
    });
  });

  describe("GET /api/v1/updates", () => {
    it("should set SSE headers and start streaming", (done) => {
      request(app)
        .get("/api/v1/updates")
        .on("response", (res) => {
          expect(res.status).toBe(200);
          expect(res.headers["content-type"]).toContain("text/event-stream");
          expect(res.headers["cache-control"]).toBe("no-cache");
          res.destroy();
          done();
        })
        .on("error", () => {
          // Connection destroyed is expected
          done();
        });
    });
  });
});
