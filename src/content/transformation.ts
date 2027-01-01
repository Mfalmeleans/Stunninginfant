/** One before-and-after pair, as the homepage slider needs it. */
export type ComparisonFrame = {
  label: string;
  note: string;
  src: string;
  alt: string;
  width?: number;
  height?: number;
};

export type Comparison = {
  title: string;
  summary: string;
  conceptLabel: string;
  before: ComparisonFrame;
  after: ComparisonFrame;
};
