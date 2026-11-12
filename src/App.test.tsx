import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, expect, it } from "vitest";
import App from "./App";

beforeEach(() => localStorage.clear());
it("starts a configured game and exposes rules and a real station board", () => {
  render(<App />);
  expect(
    screen.getByRole("heading", { name: "にっぽん鉄道旅" }),
  ).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText("プレイ年数"), {
    target: { value: "1" },
  });
  fireEvent.click(screen.getByRole("button", { name: "このメンバーで出発" }));
  expect(screen.getByText("1年目")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "サイコロを振る" })).toBeEnabled();
  expect(
    screen.getByRole("button", { name: "東京の駅情報" }),
  ).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "あそびかた" }));
  expect(screen.getByRole("dialog")).toHaveTextContent("3月の決算");
});
it("opens a card, chooses a target, resolves sabotage and advances to the next player", () => {
  render(<App />);
  fireEvent.click(screen.getByRole("button", { name: "このメンバーで出発" }));
  fireEvent.click(screen.getByRole("button", { name: "手札を開く" }));
  fireEvent.click(screen.getByRole("button", { name: "足止めカードを使う" }));
  fireEvent.click(screen.getByRole("button", { name: "あかねを対象にする" }));
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(
    screen.getByRole("button", { name: "次の社長へ" }),
  ).toBeInTheDocument();
  expect(screen.getAllByText(/次の手番を1回お休み/).length).toBeGreaterThan(0);
});
