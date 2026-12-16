import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import FilterSidebar from "../../src/components/FilterSection";
import { getAllCategories } from "../../src/services/OpenBookRank";
import { categories, makeCategory } from "../helpers/fixtures";

vi.mock("../../src/services/OpenBookRank");

const onChange = vi.fn();

beforeEach(() => {
  onChange.mockReset();
  vi.mocked(getAllCategories).mockResolvedValue(categories);
});

async function renderFilters() {
  render(<FilterSidebar onChange={onChange} />);
  await screen.findByRole("checkbox", { name: "Classics" });
}

describe("FilterSidebar", () => {
  it("selects several categories, and All Books resets them", async () => {
    await renderFilters();
    const all = screen.getByRole("checkbox", { name: "All Books" });
    expect(all).toBeChecked();

    await userEvent.click(screen.getByRole("checkbox", { name: "Science Fiction" }));
    await userEvent.click(screen.getByRole("checkbox", { name: "Classics" }));
    expect(onChange).toHaveBeenLastCalledWith({ categories: ["sci-fi", "classics"] });
    expect(all).not.toBeChecked();

    await userEvent.click(screen.getByRole("checkbox", { name: "Science Fiction" }));
    expect(onChange).toHaveBeenLastCalledWith({ categories: ["classics"] });

    await userEvent.click(all);
    expect(onChange).toHaveBeenLastCalledWith({ categories: [] });
    expect(all).toBeChecked();
  });

  it.each([
    ["yearFrom", () => screen.getAllByLabelText("From")[0]],
    ["yearTo", () => screen.getAllByLabelText("To")[0]],
    ["pagesFrom", () => screen.getAllByLabelText("From")[1]],
    ["pagesTo", () => screen.getAllByLabelText("To")[1]],
    ["minRating", () => screen.getByLabelText("Minimum (0–10)")],
  ])("reports %s as a number, and undefined once cleared", async (key, field) => {
    await renderFilters();
    fireEvent.change(field(), { target: { value: "8" } });
    expect(onChange).toHaveBeenLastCalledWith({ categories: [], [key]: 8 });
    fireEvent.change(field(), { target: { value: "" } });
    expect(onChange).toHaveBeenLastCalledWith({ categories: [], [key]: undefined });
  });

  it("combines search with the awards filter", async () => {
    await renderFilters();
    await userEvent.type(screen.getByLabelText("Search books"), "dune");
    const awards = screen.getByRole("checkbox", { name: "Has awards" });
    await userEvent.click(awards);
    expect(onChange).toHaveBeenLastCalledWith({
      categories: [],
      search: "dune",
      hasAwards: true,
    });
    await userEvent.click(awards);
    expect(onChange.mock.lastCall?.[0].hasAwards).toBeUndefined();
  });

  it("hides categories after the first 15 until expanded", async () => {
    vi.mocked(getAllCategories).mockResolvedValue(
      Array.from({ length: 16 }, (_, i) => makeCategory(`c${i + 1}`, `Category ${i + 1}`)),
    );
    render(<FilterSidebar />);
    await screen.findByRole("checkbox", { name: "Category 15" });
    expect(screen.queryByRole("checkbox", { name: "Category 16" })).not.toBeInTheDocument();

    const toggle = screen.getByRole("button", { name: "Toggle additional categories" });
    await userEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("checkbox", { name: "Category 16" })).toBeInTheDocument();
  });

  it("stays usable when categories fail to load", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(getAllCategories).mockRejectedValue(new Error("offline"));
    render(<FilterSidebar onChange={onChange} />);
    await waitFor(() => expect(log).toHaveBeenCalled());
    expect(screen.getByRole("checkbox", { name: "All Books" })).toBeChecked();
  });
});
