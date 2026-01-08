import React from "react";
// Mock the local API wrapper to avoid importing axios (ESM) from node_modules during test module resolution
jest.mock("./services/api", () => ({
  userAPI: {
    getProfile: jest.fn(() => Promise.resolve({ success: true, user: { xrpBalance: 0 } })),
  },
}));
import { render, screen } from "@testing-library/react";
import App from "./App";

test("renders MicroLend brand in Navbar", () => {
  render(<App />);
  const els = screen.getAllByText(/MicroLend/i);
  expect(els.length).toBeGreaterThan(0);
});
