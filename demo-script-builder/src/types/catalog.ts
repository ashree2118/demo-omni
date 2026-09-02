export type ElementScope = {
  kind: "page" | "dialog" | "form";
  name: string | null;
};

export type RawElement = {
  ref: string;
  page: string;
  tag: string;
  role: string | null;
  name: string;
  testId: string | null;
  id: string | null;
  label: string | null;
  placeholder: string | null;
  inputType: string | null;
  href: string | null;
  cssPath: string;
  rect: { x: number; y: number; w: number; h: number };
  disabled: boolean;
  inDialog: boolean;
  scope: ElementScope;
};

export type PageSnapshot = {
  url: string;
  path: string;
  title: string;
  elements: RawElement[];
  screenshot: string | null;
};

export type CrawlResult = { origin: string; pages: PageSnapshot[] };
