import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "./card";

describe("Card", () => {
  it("should render a div element", () => {
    render(<Card>content</Card>);
    expect(screen.getByText("content").tagName).toBe("DIV");
  });

  it("should render children", () => {
    render(<Card>Card body</Card>);
    expect(screen.getByText("Card body")).toBeInTheDocument();
  });

  it("should merge custom className", () => {
    render(<Card className="extra-class">c</Card>);
    expect(screen.getByText("c").className).toContain("extra-class");
    expect(screen.getByText("c").className).toContain("rounded-xl");
  });

  it("should forward HTML div attributes", () => {
    render(<Card aria-label="card label">c</Card>);
    expect(screen.getByText("c")).toHaveAttribute("aria-label", "card label");
  });
});

describe("CardHeader", () => {
  it("should render a div and accept className", () => {
    render(<CardHeader className="hdr">header</CardHeader>);
    const el = screen.getByText("header");
    expect(el.tagName).toBe("DIV");
    expect(el.className).toContain("hdr");
  });
});

describe("CardTitle", () => {
  it("should render h2 by default", () => {
    render(<CardTitle>My Title</CardTitle>);
    const title = screen.getByRole("heading", { name: "My Title" });
    expect(title.tagName).toBe("H2");
  });

  it.each(["h1", "h2", "h3", "h4", "h5", "h6"] as const)(
    "should render as %s when `as` prop is provided",
    (tag) => {
      render(<CardTitle as={tag}>{tag}</CardTitle>);
      expect(screen.getByRole("heading", { name: tag }).tagName).toBe(
        tag.toUpperCase(),
      );
    },
  );
});

describe("CardDescription", () => {
  it("should render a paragraph", () => {
    render(<CardDescription>Description text</CardDescription>);
    expect(screen.getByText("Description text").tagName).toBe("P");
  });

  it("should merge custom className", () => {
    render(<CardDescription className="custom-desc">desc</CardDescription>);
    expect(screen.getByText("desc").className).toContain("custom-desc");
    expect(screen.getByText("desc").className).toContain("text-sm");
  });
});

describe("CardContent", () => {
  it("should render children in a div", () => {
    render(<CardContent>Main content</CardContent>);
    expect(screen.getByText("Main content")).toBeInTheDocument();
  });

  it("should merge custom className", () => {
    render(<CardContent className="custom-content">content</CardContent>);
    expect(screen.getByText("content").className).toContain("custom-content");
    expect(screen.getByText("content").className).toContain("p-6");
  });
});

describe("CardFooter", () => {
  it("should render children in a div", () => {
    render(<CardFooter>Footer content</CardFooter>);
    expect(screen.getByText("Footer content")).toBeInTheDocument();
  });

  it("should merge custom className", () => {
    render(<CardFooter className="custom-footer">footer</CardFooter>);
    expect(screen.getByText("footer").className).toContain("custom-footer");
    expect(screen.getByText("footer").className).toContain("p-6");
  });
});

describe("Card composition", () => {
  it("should render all sub-components together", () => {
    render(
      <Card>
        <CardHeader>
          <CardTitle>Title</CardTitle>
          <CardDescription>Desc</CardDescription>
        </CardHeader>
        <CardContent>Content</CardContent>
        <CardFooter>Footer</CardFooter>
      </Card>,
    );
    expect(screen.getByText("Title")).toBeInTheDocument();
    expect(screen.getByText("Desc")).toBeInTheDocument();
    expect(screen.getByText("Content")).toBeInTheDocument();
    expect(screen.getByText("Footer")).toBeInTheDocument();
  });
});
