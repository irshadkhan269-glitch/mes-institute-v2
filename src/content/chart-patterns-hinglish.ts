/**
 * Hinglish narration for the Chart Pattern Library — DRAFT for MES Institute review.
 *
 * One line per chapter of every lesson in chart-patterns.ts (same slugs and step ids). Written in Roman script,
 * Hindi sentences with the usual English trading terms, in the polite "aap" form.
 *   text    shown as captions and transcript, and spoken by the voice-over
 *   speech  optional: what the voice-over reads instead of `text` (for example Hindi words in Devanagari, if that
 *           pronounces better). Captions always show `text`.
 *
 * Imported by the app and by scripts/narration.mts under Node's type stripping: no imports, only erasable TypeScript.
 */

export type HinglishLine = { text: string; speech?: string };

export const HINGLISH_LESSONS: Record<string, Record<string, HinglishLine>> = {
  "head-and-shoulders": {
    s1: { text: "Head and Shoulders ek reversal pattern hai jo uptrend ke baad ban sakta hai. Price upar jaata hai, phir thoda pullback aata hai. Yeh pehla peak left shoulder hai." },
    s2: { text: "Uske baad buyers price ko ek higher high tak le jaate hain, yahi head hai. Lekin price wapas lagbhag pehle pullback ke level tak gir jaata hai." },
    s3: { text: "Agli rally head tak nahi pahunch paati. Yahan lower high banna pehla sign hai ki buying pressure kam ho raha hai." },
    s4: { text: "Dono pullback lows ko jodiye, toh neckline milti hai. Jab tak price iske neeche close nahi karta, yeh sirf ek possible pattern hai." },
    s5: { text: "Neckline ke neeche ek clear close pattern ko complete karta hai. Aksar price purani neckline ko test karne wapas aata hai, jo ab resistance ka kaam kar sakti hai." },
    s6: { text: "Traders head se neckline tak ki doori naapte hain aur use breakdown se neeche project karte hain. Yeh ek reference hai, koi guarantee nahi. Agar price right shoulder ke upar wapas chala jaaye, toh yeh idea invalid ho jaata hai." },
  },
  "inverse-head-and-shoulders": {
    s1: { text: "Inverse Head and Shoulders iska mirror image hai: downtrend ke baad ek possible bullish reversal. Pehla dip aur bounce left shoulder banate hain." },
    s2: { text: "Sellers price ko ek lower low tak le jaate hain, yahi head hai, lekin wahan tik nahi paate. Price wapas pehle bounce ke level tak recover karta hai." },
    s3: { text: "Agla dip head se upar hi ruk jaata hai. Higher low dikhata hai ki selling pressure khatam ho raha hai." },
    s4: { text: "Neckline dono bounce highs ko jodti hai. Yahi woh line hai jise buyers ko paar karna hai." },
    s5: { text: "Neckline ke upar ek strong close pattern ko complete karta hai. Agar pullback purani neckline ke upar hold kare, toh yeh ek common second confirmation hai." },
    s6: { text: "Measured target ke liye head se neckline tak ki height ko breakout se upar project kijiye. Agar price right shoulder ke low ke neeche close kare, toh setup invalid ho jaata hai." },
  },
  "double-top": {
    s1: { text: "Double top uptrend ke baad banta hai, jab price ek hi area se do baar reject hota hai. Yeh raha pehla peak." },
    s2: { text: "Price neeche ek valley tak aata hai. Yeh valley low pattern ka sabse important level ban jaata hai." },
    s3: { text: "Buyers phir koshish karte hain, lekin pehle peak ke paas ruk jaate hain. Ek hi level par do baar fail hona batata hai ki wahan supply wait kar rahi hai." },
    s4: { text: "Pattern tabhi complete hota hai jab price valley low ke neeche close kare. Usse pehle yeh sirf ek range hai." },
    s5: { text: "Measured target pattern ki height hai, jo breakdown se neeche project ki jaati hai. Agar price peaks ke upar wapas close kare, toh pattern cancel ho jaata hai." },
  },
  "double-bottom": {
    s1: { text: "Double bottom downtrend ke end ka sign ho sakta hai. Price ek low tak girta hai aur bounce karta hai. Yeh pehla bottom hai." },
    s2: { text: "Bounce dono lows ke beech ek peak par ruk jaata hai. Ise mark kijiye: yahi line pattern ko confirm karti hai." },
    s3: { text: "Sellers wapas aate hain, lekin price ko pehle low ke neeche nahi le ja paate. Usi area par demand hold kar rahi hai." },
    s4: { text: "Middle peak ke upar close double bottom ko complete karta hai. Breakout ke saath volume badhta hai ya nahi, is par nazar rakhiye." },
    s5: { text: "Reference target ke liye pattern ki height ko breakout se upar project kijiye. Agar price lows ke neeche wapas close kare, toh idea fail ho gaya hai." },
  },
  "ascending-triangle": {
    s1: { text: "Ascending triangle aksar uptrend ke andar ek pause ki tarah banta hai. Price baar-baar ek hi ceiling se takraata hai, yaani ek flat resistance line." },
    s2: { text: "Har pullback pichhle wale se upar khatam hota hai. Rising lows dikhate hain ki buyers har baar pehle hi entry le rahe hain." },
    s3: { text: "Flat top aur rising bottom: range tight hoti jaati hai. Kuch na kuch toh hoga, lekin direction sirf breakout se hi confirm hoti hai." },
    s4: { text: "Badhte volume ke saath resistance ke upar close classic breakout hai. Purani ceiling aksar nayi floor ban jaati hai." },
    s5: { text: "Measured target triangle ke sabse chaude hisse se nikalta hai, jo breakout se upar project hota hai. Agar price last rising low ke neeche wapas gir jaaye, toh setup fail ho gaya." },
  },
  "descending-triangle": {
    s1: { text: "Descending triangle iska bearish version hai: downtrend mein ek pause, jahan price baar-baar ek hi floor par aakar rukta hai." },
    s2: { text: "Har bounce pichhle wale se neeche peak karta hai. Falling highs ka matlab hai ki sellers aur aggressive ho rahe hain." },
    s3: { text: "Floor ke neeche ek clear close pattern ko complete karta hai. Purana support ab resistance ka kaam kar sakta hai." },
    s4: { text: "Reference target ke liye triangle ki height ko breakdown se neeche project kijiye. Agar price last lower high ke upar wapas chala jaaye, toh yeh invalid ho jaata hai." },
  },
  "bull-flag": {
    s1: { text: "Bull flag ki shuruaat ek flagpole se hoti hai: ek tez aur sharp rally, jismein participation strong hota hai." },
    s2: { text: "Uske baad price ek tight, orderly channel mein dheere-dheere neeche aata hai. Yahi flag hai: yeh ek pause hai, reversal nahi, jab tak yeh shallow rehta hai." },
    s3: { text: "Healthy flag pole ka sirf chhota sa hissa retrace karta hai, aur flag bante waqt volume aam taur par shaant ho jaata hai." },
    s4: { text: "Upper flag line ke upar close signal deta hai ki trend phir se shuru ho sakta hai. Yahan volume badhna is move ko support karta hai." },
    s5: { text: "Flagpole ki length ko breakout se project karne par measured target milta hai. Agar price flag ke low ke neeche toot jaaye, toh setup valid nahi rehta." },
  },
  "cup-and-handle": {
    s1: { text: "Cup and handle ek pichhle high se rounded decline ke saath shuru hota hai. Yeh cup ka left side hai." },
    s2: { text: "Price curve banate hue wapas purane high tak aata hai, aur U-shape ka cup poora hota hai. Rounded base dikhata hai ki selling dheere-dheere buying mein badal rahi hai." },
    s3: { text: "Rim ke paas price thodi der ke liye ek chhote handle mein dip karta hai. Cup ke upper part mein shallow handle zyada clean version hai." },
    s4: { text: "Pattern tab confirm hota hai jab price rim ke upar close kare, aur behtar hai ki us waqt volume bhi badh raha ho." },
    s5: { text: "Reference target ke liye cup ki depth ko rim ke upar project kijiye. Agar price handle ke low ke neeche gir jaaye, toh setup invalid ho jaata hai." },
  },
};
