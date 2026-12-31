// Reviewed tasks are compiled into the Worker. No public input can expand this set.
export const slots = 10
export const themes = [
  [
    "weather",
    "A moving hail front crosses two sites at different ticks. Separate forecast issue, arrival, clearance and damage.",
  ],
  [
    "hydrology",
    "A watershed receives a flood pulse after heavy rain. Reconcile storage, infiltration, runoff and spill with no negative stocks.",
  ],
  [
    "materials",
    "A cold store loses power for six hours. Track temperature exposure by lot without treating all inventory as spoiled.",
  ],
  [
    "water",
    "Two farms share a drought allocation. Reconcile withdrawal, conveyance loss and rights remaining after curtailment.",
  ],
  [
    "orchard",
    "A late frost strikes at bloom. Compare perennial recovery and harvest capacity over successive seasons.",
  ],
  [
    "pricing",
    "Supply overwhelms a seasonal regional market. Compare price recovery and elasticity against fixed external prices.",
  ],
  [
    "fleet",
    "A washout blocks a route during a loaded trip. Preserve title, custody, load condition and driver time across rerouting.",
  ],
  [
    "nutrients",
    "Rain follows a fertilizer application. Separate soil carryover, nutrient loss and uptake with explicit mass units.",
  ],
  [
    "plots",
    "Harvest capacity is constrained by soil trafficability after rain. Compare delay, compaction and next-season yield.",
  ],
  [
    "finance",
    "An insured delivery fails during a grid outage. Separate cash, receivables, claim timing and double recovery.",
  ],
] as const
const studies = [
  "Find primary-source evidence and realistic parameter ranges. Identify the largest uncertainty.",
  "Design a minimal YAML scenario and give a tick-by-tick worked counterfactual with units.",
  "Write a candidate TypeScript change as a unified diff against the supplied module. Keep the simulation kernel independent.",
  "Construct a deterministic adverse replay trace, including a same-tick conflict and restart. Give expected invariants.",
  "Design the operator paperwork and telemetry required to respond to the event, including publication delays and private evidence.",
  "Compare two regional cases using published data. Explain where one rule fails to generalize.",
  "Write a standalone TypeScript reference calculation and reproducible input vector to validate the mechanism independently.",
  "Analyze the impact on one nonproducer business. Specify contract and settlement failures with dates, prices and units.",
  "Find an information leak or unrealistic perfect foresight in the proposed mechanism and design an observation boundary.",
  "Define the smallest field study or historical comparison capable of falsifying this rule and a concrete acceptance criterion.",
]
export const campaign = studies.flatMap((study, round) =>
  themes.map(([module, question], i) => ({
    id: "study-" + module + "-" + String(round + 1),
    text:
      question +
      " " +
      study +
      " Compare a no-event baseline against a single intervention. Seed " +
      String(8100 + round * slots + i) +
      ". Distinguish simulations from observations.",
    module,
  })),
)

// Only compiled jobs may request a publishable artifact. Numeric Board IDs cannot match.
export const pilot = {
  id: "build-claim-window-v1",
  module: "finance",
  text: [
    "Design a synthetic short-deadline variant of the two-farm hail insurance scenario.",
    "The baseline requires damage notice within 4 ticks and claim within 9 ticks after harvest.",
    "Inspection takes 2 ticks. An amended ticket may be required.",
    "Pick exactly one tighter notice window (1..3 ticks) and one tighter claim window (4..8).",
    "Show an exact deadline and one late filing, and include exactly one fenced json block",
    'containing only {"noticeTicks":integer,"claimTicks":integer}. No other code fences.',
  ].join(" "),
}
