// The running order. Notes are the video script (script/kering_video_script.tex), with the model's numbers.
import type { SlideDef } from "@/deck/types"
import { D, V, W, R, GM, fmt } from "@/lib/data"
import { Cover, Summary, Business, Activity, GUCCI_SHARE, PROFIT_DROP, SALES_DROP } from "./intro"
import { Leverage, Returns, Cash, Liquidity, Debt, Market } from "./middle"
import { Wacc, Forecast, Dcf, Sensitivity, MonteCarlo } from "./valuation"
import { Risks, Conclusion, Thanks, Methodology, Ratios } from "./close"

const OS = "Ophélie Samou", RS = "Reda Salhi", FE = "Fatima Ezzahra El Mouden", FZ = "Fatima Zohra El Ayadi", AP = "Appendix"
const e = fmt.eur, p1 = (v: number) => fmt.pct(v, 1), p2 = (v: number) => fmt.pct(v, 2)
const H = D.history

export const SLIDES: SlideDef[] = [
  {
    id: "cover", title: "Cover", speaker: OS, chapter: 0, scene: "wordmark", Comp: Cover,
    trigger: "Assemble the logo", enterSound: "chime",
    onTrigger: ({ stage, play }) => { stage?.replay(); play("chime") },
    notes: `Hello everyone. I'm Ophélie Samou, and with Reda Salhi, Fatima Ezzahra El Mouden and Fatima Zohra El Ayadi, we're going to present our analysis of Kering, the French luxury group behind Gucci and Saint Laurent. Let's start with the conclusion: we recommend to SELL the stock. We think it's worth about ${e(V.target)} a share, around ${fmt.pct(-V.upside, 0)} less than today's price of ${e(V.price)}.`,
  },
  {
    id: "summary", title: "Investment summary", speaker: OS, chapter: 0, scene: "ambient", Comp: Summary,
    trigger: "Stamp the verdict", onTrigger: ({ play }) => play("impact"),
    notes: `Why? Three simple reasons. First, Gucci is still shrinking, and Gucci is ${fmt.pct(GUCCI_SHARE, 0)} of sales and more than half of the profits. Second, when sales fall in luxury, profits fall much faster: sales are down ${fmt.pct(-SALES_DROP, 0)} since 2023, profits are down ${fmt.pct(-PROFIT_DROP, 0)}. And third, the share price already assumes a strong comeback that we don't see in the numbers yet. To be fair, there's also a lot to like about Kering, and we'll come back to that.`,
  },
  {
    id: "business", title: "Business", speaker: OS, chapter: 1, scene: "ambient", Comp: Business,
    notes: `So, who is Kering? It's run by the Pinault family, through their holding Artémis. It owns Gucci, Saint Laurent, Bottega Veneta, Balenciaga, jewellery brands like Boucheron, and an eyewear business, with more than 1,700 of its own stores. 2025 was a turning point: a new CEO, Luca de Meo, and the sale of the beauty business to L'Oréal for 4 billion euros. His plan is called ReconKering: reset in 2026, rebuild by 2028, reclaim by 2030.`,
  },
  {
    id: "activity", title: "Activity", speaker: OS, chapter: 1, scene: "ambient", Comp: Activity,
    trigger: "Isolate Gucci", onTrigger: ({ play }) => play("tick"),
    notes: `Here's the problem in one chart. Sales went from ${fmt.bn(H.revenue[0])} in 2022 to ${fmt.bn(H.revenue[3])} in 2025, down ${fmt.pct(1 - H.revenue[3] / H.revenue[0], 0)}. Over the same period, the operating margin went from ${p1(H.margin[0])} to just ${p1(H.margin[3])}. On the right, you can see where the drop comes from: Gucci alone explains three-quarters of it. In 2026 the decline has stopped for the group, but Gucci was still down 6% in the third quarter. Reda will now explain why profits fell so much faster than sales.`,
  },
  {
    id: "leverage", title: "Sales vs profits", speaker: RS, chapter: 2, scene: "ambient", Comp: Leverage,
    notes: `Thanks, Ophélie. In luxury, most costs don't move with sales: you still pay for the shops, the staff and the marketing. So when Kering's sales fell by ${fmt.pct(-SALES_DROP, 0)}, its operating profit fell by ${fmt.pct(-PROFIT_DROP, 0)}. The cost of the products stays at about a quarter of sales, but the other costs grow from 52% to 62% of sales. There is good news, though: the gross margin is still above ${GM}. Customers still pay full price. There are just fewer of them.`,
  },
  {
    id: "returns", title: "Returns", speaker: RS, chapter: 2, scene: "ambient", Comp: Returns,
    notes: `Now, what does this mean for shareholders? The table on the right breaks down the return on equity. How Kering uses its assets and its debt barely changed. The whole fall comes from the margin, which went from 15% to almost zero. And the key point: Kering now earns ${p1(R.roic["2025"])} on the money invested in the business, while that money costs ${p1(W.wacc)}. In other words, since 2024, Kering hasn't been earning its cost of capital.`,
  },
  {
    id: "cash", title: "Cash", speaker: RS, chapter: 2, scene: "ambient", Comp: Cash,
    notes: `Cash, on the other hand, is still solid. Even in a bad year like 2025, Kering generated ${fmt.bn(D.extras.fcf["2025"])} of cash. The question is where it went. In 2023 and 2024, 3.5 billion went into prestige buildings, and 5.1 billion into buying stakes in Valentino and Creed. In 2025, Kering changed course: it sold 2.1 billion euros of property, and cut the dividend from 14 euros to 4. Fatima Ezzahra will now look at the balance sheet.`,
  },
  {
    id: "liquidity", title: "Liquidity", speaker: FE, chapter: 3, scene: "ambient", Comp: Liquidity,
    notes: `Thank you, Reda. First, there's no cash problem. Kering's short-term assets cover its short-term debts ${fmt.x(R.currentRatio["2025"], 1)}, and on top of that, L'Oréal paid 4 billion euros in March 2026. One ratio looks weak, the quick ratio, but that's normal in luxury: brands keep almost a year of stock. And the good news is that stock is now going down, by ${fmt.bn(D.extras.inventory["2023"] - D.extras.inventory["2025"])} since 2023.`,
  },
  {
    id: "debt", title: "Debt", speaker: FE, chapter: 3, scene: "ambient", Comp: Debt,
    notes: `Debt peaked in 2024, at ${fmt.bn(D.netDebt.values[1])}, or ${fmt.x(D.netDebt.leverage[1], 1)} EBITDA. With the money from the beauty sale, net debt drops to about ${fmt.bn(D.netDebt.values[3], 0)}, only ${fmt.x(D.netDebt.leverage[3], 1)} EBITDA. That's comfortable. But there's a catch: profits used to cover interest ${fmt.x(R.interestCover["2023"], 0)}, now only ${fmt.x(R.interestCover["2025"], 0)}, and borrowing costs almost twice as much as in 2023. So the balance sheet is safe, but it's not the big cushion it used to be.`,
  },
  {
    id: "market", title: "Market value", speaker: FE, chapter: 3, scene: "ambient", Comp: Market,
    notes: `The market has punished Kering: the share price is down ${fmt.pct(1 - D.sharePrice.kering[D.sharePrice.kering.length - 1] / 100, 0)} since January 2022, while European stocks went up ${fmt.pct(D.sharePrice.stoxx[D.sharePrice.stoxx.length - 1] / 100 - 1, 0)}. But look at the table: valuation multiples actually went up in 2025. The price-to-earnings ratio reached ${R.pe["2025"].toFixed(0)}. That's because profits fell even faster than the price. In other words, investors are paying for a recovery, not for today's profits.`,
  },
  {
    id: "wacc", title: "Cost of capital", speaker: FE, chapter: 4, scene: "ambient", Comp: Wacc,
    notes: `To value Kering, we need to know what its capital costs. For a safe investment we use the French 10-year government bond: ${p2(W.rf)}. For the market, we take the average monthly return of the STOXX 600 over the last three years, which gives ${p2(W.rm)} a year. With a beta of ${W.beta.toFixed(2)}, the cost of equity is ${p2(W.ke)}. For debt, we divide interest paid by total borrowings: ${p2(W.kd)} before tax. Mixing the two gives a cost of capital of ${p2(W.wacc)}. Our own calculation of the beta was higher, so if anything, we are being generous to Kering. Fatima Zohra will now tell you what Kering is worth.`,
  },
  {
    id: "forecast", title: "Forecast", speaker: FZ, chapter: 5, scene: "ambient", Comp: Forecast,
    notes: `Thank you. For the forecast, the brief gave us two options. The average growth of the last three years is ${p1(D.forecast.growthRule)}, so the rule says zero. We used our own estimates instead: minus 1.5% in 2026, in line with this year's sales, then plus 4% and plus 5% as Gucci slowly recovers, and 2% a year after that. We keep today's margins, and the average investment of the last three years, about one billion euros a year.`,
  },
  {
    id: "dcf", title: "Value", speaker: FZ, chapter: 5, scene: "ambient", Comp: Dcf,
    notes: `That gives free cash flows of around 850 million euros a year. Discounted at our cost of capital, the business is worth ${fmt.bn(V.ev)}. Once we take out the debt and the minority shareholders, that's ${e(V.vps0)} per share at the end of 2025. Brought forward to today, the same date as the share price, and net of the dividends already paid, that's ${e(V.vps)} per share.`,
  },
  {
    id: "sensitivity", title: "Sensitivity", speaker: FZ, chapter: 5, scene: "terrain", interactive3d: true, Comp: Sensitivity,
    trigger: "Fly around the terrain", onTrigger: ({ stage, play }) => { stage?.toggleAuto(); play("whoosh") },
    notes: `Of course, this depends on our assumptions. If we change the cost of capital and the long-term growth within sensible limits, the value stays between ${e(D.extras.sensLo)} and ${e(D.extras.sensHi)}. Each block is one DCF; the glass plane is today's share price, and almost nothing reaches it. What really moves the result is the margin: each extra point is worth about ${e(V.perPoint)} per share.`,
  },
  {
    id: "montecarlo", title: "Simulations", speaker: FZ, chapter: 5, scene: "montecarlo", interactive3d: true, Comp: MonteCarlo,
    trigger: "Run the 10,000 simulations", enterSound: "rise", onTrigger: ({ stage, play }) => { stage?.replay(); play("rise") },
    notes: `So we ran 10,000 simulations, changing all these inputs at random. Each particle is one of them. Only ${fmt.pct(D.monteCarlo.probAbove, 0)} give a value above today's price. This is a stress test, not a probability: it depends on the ranges we chose. We also worked backwards: for ${e(V.price)} to make sense, Kering would need a margin of ${p1(V.implied)} forever. That's more than in 2024, and far more than the ${p1(D.forecast.h1Margin["2026"])} of early 2026.`,
  },
  {
    id: "risks", title: "Risks", speaker: FZ, chapter: 6, scene: "ambient", Comp: Risks,
    notes: `What could prove us wrong? Mainly, a faster Gucci recovery. A buy-out by the Pinault family is another possibility. On the other side, US tariffs and more restructuring costs could make things worse.`,
  },
  {
    id: "conclusion", title: "Conclusion", speaker: FZ, chapter: 0, scene: "rings", interactive3d: true, Comp: Conclusion,
    trigger: "Reveal the target", onTrigger: ({ stage, play }) => { stage?.doBurst(); play("impact") },
    notes: `To sum up: Kering is a great business, with iconic brands, a ${GM} gross margin and a healthy balance sheet. But today it doesn't earn its cost of capital, and the share price already counts on a strong comeback. Averaging our three scenarios gives a target of ${e(V.target)}, so our recommendation is to SELL. We would change our mind if Gucci starts growing again and margins move back above 15%.`,
  },
  {
    id: "thanks", title: "Thank you", speaker: FZ, chapter: 0, scene: "ambient", Comp: Thanks,
    trigger: "Applause", onTrigger: ({ stage, play }) => { stage?.doBurst(); play("applause") },
    notes: `Thank you for your attention.`,
  },
  {
    id: "methodology", title: "Methodology and sources", speaker: AP, chapter: 0, scene: "ambient", Comp: Methodology,
    notes: `Appendix, for questions: data sources, leases, real estate, and how the valuation date is aligned with the share price (valued at 31/12/2025, Beauté price discounted to then, rolled to 4/12/2026 at the cost of equity, net of ${e(V.divPaid, 2)} of dividends).`,
  },
  {
    id: "ratios", title: "Ratio dashboard", speaker: AP, chapter: 0, scene: "ambient", Comp: Ratios,
    notes: `Appendix, for questions: full ratio dashboard 2023–2025.`,
  },
]
