import { beforeEach, describe, expect, it, vi } from "vitest";
import { isValidElement, type ReactElement, type ReactNode } from "react";
import { Layout } from "./Layout";

// Unit-test the shell's handlers directly. No DOM, browser or new test dependency.
const controls = vi.hoisted(() => ({
  menuOpen: false,
  query: "",
  setMenuOpen: vi.fn(),
  setQuery: vi.fn(),
  navigate: vi.fn(),
  pathname: "/",
  search: "",
  effects: [] as Array<() => void>,
  refIndex: 0,
  buttonFocus: vi.fn(),
  linkFocus: vi.fn(),
}));
vi.mock("react", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react")>();
  return {
    ...actual,
    useState: (initial: unknown) =>
      initial === false
        ? [controls.menuOpen, controls.setMenuOpen]
        : [controls.query, controls.setQuery],
    useRef: () => ({
      current: {
        focus:
          controls.refIndex++ === 0 ? controls.buttonFocus : controls.linkFocus,
      },
    }),
    useEffect: (effect: () => void) => {
      controls.effects.push(effect);
    },
  };
});
vi.mock("react-router-dom", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react-router-dom")>()),
  useNavigate: () => controls.navigate,
  useLocation: () => ({ pathname: controls.pathname, search: controls.search }),
  useParams: () => ({}),
}));

function find(
  node: ReactNode,
  predicate: (element: ReactElement<any>) => boolean,
): ReactElement<any> | undefined {
  if (Array.isArray(node)) {
    for (const child of node) {
      const result = find(child, predicate);
      if (result) return result;
    }
  }
  if (isValidElement<any>(node)) {
    if (predicate(node)) return node;
    return find(node.props.children, predicate);
  }
}

beforeEach(() => {
  controls.menuOpen = false;
  controls.query = "";
  controls.pathname = "/";
  controls.search = "";
  controls.effects = [];
  controls.refIndex = 0;
  vi.clearAllMocks();
});

describe("navigation keyboard and search controls", () => {
  it("opens the labeled collapsible navigation and moves focus to its first link", () => {
    const root = Layout({ children: null });
    const toggle = find(
      root,
      (element) => element.props["aria-controls"] === "workspace-navigation",
    )!;
    expect(toggle.props["aria-expanded"]).toBe(false);
    expect(toggle.props["aria-label"]).toBe("Open navigation");
    toggle.props.onClick();
    expect(controls.setMenuOpen).toHaveBeenCalledWith(true);

    controls.menuOpen = true;
    controls.effects = [];
    controls.refIndex = 0;
    const opened = Layout({ children: null });
    expect(
      find(opened, (element) => element.props.id === "workspace-navigation")!
        .props.className,
    ).toContain("is-open");
    expect(
      find(
        opened,
        (element) => element.props["aria-controls"] === "workspace-navigation",
      )!.props["aria-label"],
    ).toBe("Close navigation");
    controls.effects[1]();
    expect(controls.linkFocus).toHaveBeenCalledOnce();
  });

  it("closes on Escape from anywhere inside the shell and restores toggle focus", () => {
    controls.menuOpen = true;
    const root = Layout({ children: null });
    const preventDefault = vi.fn();
    root.props.onKeyDown({ key: "Escape", preventDefault });
    expect(preventDefault).toHaveBeenCalledOnce();
    expect(controls.setMenuOpen).toHaveBeenCalledWith(false);
    expect(controls.buttonFocus).toHaveBeenCalledOnce();
  });

  it("does not intercept other keyboard input or Escape when already closed", () => {
    const root = Layout({ children: null });
    const preventDefault = vi.fn();
    root.props.onKeyDown({ key: "Escape", preventDefault });
    root.props.onKeyDown({ key: "Enter", preventDefault });
    expect(preventDefault).not.toHaveBeenCalled();
    expect(controls.buttonFocus).not.toHaveBeenCalled();
    expect(controls.setMenuOpen).not.toHaveBeenCalled();
  });

  it("submits trimmed gene search to the working catalog route", () => {
    controls.query = "  FOLR1, EPCAM  ";
    const root = Layout({ children: null });
    const form = find(
      root,
      (element) => element.props["aria-label"] === "Site gene search",
    )!;
    const preventDefault = vi.fn();
    form.props.onSubmit({ preventDefault });
    expect(preventDefault).toHaveBeenCalledOnce();
    expect(controls.navigate).toHaveBeenCalledWith(
      "/database?q=FOLR1%2C%20EPCAM",
    );
  });

  it("closes on route/query changes and restores the URL search term", () => {
    controls.menuOpen = true;
    controls.pathname = "/database";
    controls.search = "?q=EPCAM";
    Layout({ children: null });
    controls.effects[0]();
    expect(controls.setMenuOpen).toHaveBeenCalledWith(false);
    expect(controls.setQuery).toHaveBeenCalledWith("EPCAM");
  });
});
