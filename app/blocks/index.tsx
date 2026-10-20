/**
 * The block registry: one component per block of the school's inventory (directive Part 11).
 * Every page is assembled only from these, in the order header, hero, sections, closing band, footer.
 */
import type { ReactNode } from "react";
import type { Block, BlockType } from "~/schema/blocks.generated";
import type { RenderCtx } from "~/lib/render";
import { HeroHome } from "./hero-home";
import { HeroPage } from "./hero-page";
import { IdentityBar } from "./identity-bar";
import { Mission } from "./mission";
import { ExploreGrid } from "./explore-grid";
import { ProgramsStepper } from "./programs-stepper";
import { Pillars } from "./pillars";
import { Cards3 } from "./cards-3";
import { FaithBand } from "./faith-band";
import { Partnering } from "./partnering";
import { ClosingBand } from "./closing-band";
import { Prose } from "./prose";
import { TwoColumn } from "./two-column";
import { TableBand } from "./table-band";
import { FeatureGrid } from "./feature-grid";
import { StepsDiagram } from "./steps-diagram";
import { Faq } from "./faq";
import { StaffGrid } from "./staff-grid";
import { CardList } from "./card-list";
import { FactStrip } from "./fact-strip";
import { QuoteBand } from "./quote-band";
import { CtaInline } from "./cta-inline";
import { FormEmbed } from "./form-embed";
import { Figure } from "./figure";
import { FilterBar } from "./filter-bar";
import { ResourceList } from "./resource-list";
import { Cards } from "./cards";
import { Notice } from "./notice";
import { Document } from "./document";
import { CrossDivider } from "./cross-divider";
import { Calendar } from "./calendar";
import { Seasonal } from "./seasonal";

export type BlockOf<T extends BlockType> = Extract<Block, { type: T }>;

export interface BlockProps<T extends BlockType> {
  block: BlockOf<T>;
  /** 1-based position on the page; the heading id is b{n}-h */
  n: number;
  ctx: RenderCtx;
  /** The block that follows, for blocks that take their ground from it (the filter bar). */
  next?: Block;
  /** Every block of the page, for rules that look across blocks (the Gala filter label). */
  blocks: Block[];
}

type Renderer<T extends BlockType> = (props: BlockProps<T>) => ReactNode;

const REGISTRY: { [T in BlockType]?: Renderer<T> } = {
  "hero-home": HeroHome,
  "hero-page": HeroPage,
  "identity-bar": IdentityBar,
  mission: Mission,
  "explore-grid": ExploreGrid,
  "programs-stepper": ProgramsStepper,
  pillars: Pillars,
  "cards-3": Cards3,
  "faith-band": FaithBand,
  partnering: Partnering,
  "closing-band": ClosingBand,
  prose: Prose,
  "two-column": TwoColumn,
  "table-band": TableBand,
  "feature-grid": FeatureGrid,
  "steps-diagram": StepsDiagram,
  faq: Faq,
  "staff-grid": StaffGrid,
  "card-list": CardList,
  "fact-strip": FactStrip,
  "quote-band": QuoteBand,
  "cta-inline": CtaInline,
  "form-embed": FormEmbed,
  figure: Figure,
  "filter-bar": FilterBar,
  "resource-list": ResourceList,
  cards: Cards,
  notice: Notice,
  document: Document,
  "cross-divider": CrossDivider,
  calendar: Calendar,
  seasonal: Seasonal,
};

export function renderBlock(block: Block, n: number, ctx: RenderCtx, blocks: Block[]): ReactNode {
  const Component = REGISTRY[block.type] as Renderer<BlockType> | undefined;
  if (!Component) throw new Error(`no renderer for block "${block.type}"`);
  return <BlockFrame block={block} n={n} ctx={ctx} blocks={blocks} Component={Component} key={n} />;
}

/**
 * Renders one block. The mockup notes are review aids and are not built, but the CONFIRM marks
 * inside them keep their place in the page's numbering so that every anchor matches the mockups.
 */
function BlockFrame({ block, n, ctx, blocks, Component }: BlockProps<BlockType> & { Component: Renderer<BlockType> }) {
  const note = (block.fields as { mockup_note?: string }).mockup_note;
  if (note) for (const m of note.matchAll(/\[\[CONFIRM:[^\]]*\]\]/g)) ctx.confirm(m[0]);
  return <Component block={block} n={n} ctx={ctx} next={blocks[n]} blocks={blocks} />;
}
