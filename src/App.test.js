import { render, screen } from "@testing-library/react";
import App from "./App";

beforeEach(() => {
  global.fetch = jest.fn().mockResolvedValue({
    ok: false,
    json: async () => ({ success: false, message: "Not signed in." })
  });
});

afterEach(() => jest.resetAllMocks());

test("shows the CrossTalk sign-in screen when no session exists", async () => {
  render(<App />);
  expect(await screen.findByRole("heading", { name: /sign in to crosstalk/i })).toBeInTheDocument();
});
