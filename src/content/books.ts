import type { Scene } from "../components/BookScene";

export type Lang = "en" | "hi";
export type Text = Record<Lang, string>;

export type BookStep = { scene: Scene; title: Text; text: Text };
export type BookLesson = { title: Text; idea: Text; action: Text };

export type Book = {
  slug: string;
  title: string;
  author: string;
  /** File in public/. */
  cover: string;
  art: Scene;
  hook: Text;
  minutes: number;
  source: string;
  /** Offer a calendar event on the last step. */
  plan?: boolean;
  steps: BookStep[];
  lessons: BookLesson[];
  /** Show the time and life-bucket exercises with their money safety note. */
  exercises?: boolean;
  /** Short lines quoted from the book; Hindi is our translation. */
  quotes: Text[];
};

const dieWithZeroSteps: BookStep[] = [
  {
    scene: "road",
    title: { en: "What are you saving for?", hi: "आप किस लिए बचा रहे हैं?" },
    text: {
      en: "You’ve saved enough for a road trip with Dad. You could keep earning interest. But how many summers can you both get away?",
      hi: "आपने पापा के साथ घूमने जाने लायक पैसे बचा लिए हैं। पैसे रखे रहेंगे तो ब्याज मिलेगा। पर आप दोनों साथ में कितनी और गर्मियाँ घूम पाएँगे?",
    },
  },
  {
    scene: "photos",
    title: { en: "Memory dividends", hi: "यादों का मुनाफ़ा" },
    text: {
      en: "The trip lasts a week. Years later, you’re still laughing about the wrong turn. Perkins calls that extra joy a memory dividend.",
      hi: "सफ़र एक हफ़्ते का होता है। सालों बाद भी आप उस गलत मोड़ पर हँसते हैं। पर्किन्स इस बार-बार मिलने वाली खुशी को “मेमोरी डिविडेंड” कहते हैं।",
    },
  },
  {
    scene: "hike",
    title: { en: "The window for a long hike", hi: "लंबी पैदल चढ़ाई का समय" },
    text: {
      en: "A bigger budget in ten years can buy a nicer hotel. It can’t guarantee you’ll both be able to climb the mountain.",
      hi: "दस साल बाद ज़्यादा पैसों से अच्छा होटल मिल सकता है। पर यह पक्का नहीं कि तब आप दोनों पहाड़ चढ़ पाएँगे।",
    },
  },
  {
    scene: "signs",
    title: { en: "Give “someday” a date", hi: "“कभी” को एक तारीख दीजिए" },
    text: {
      en: "Perkins calls these time buckets. Match each dream to a stage of life. Hike this summer, tour by train in five years.",
      hi: "पर्किन्स इन्हें “टाइम बकेट” कहते हैं। हर सपने को ज़िंदगी के सही पड़ाव से जोड़िए। इस साल पहाड़ की चढ़ाई, पाँच साल बाद ट्रेन का सफ़र।",
    },
  },
  {
    scene: "gift",
    title: { en: "Give when it matters", hi: "तब दीजिए जब काम आए" },
    text: {
      en: "Dad offers to cover the fuel. A small gift now makes the trip possible, and he gets to enjoy it with you.",
      hi: "पापा कहते हैं कि पेट्रोल का खर्च वे देंगे। आज की छोटी मदद से सफ़र हो पाता है, और वे खुद भी इसका आनंद लेते हैं।",
    },
  },
  {
    scene: "sail",
    title: { en: "Keep a safety net", hi: "सुरक्षा का इंतज़ाम रखिए" },
    text: {
      en: "Nobody knows how long the voyage will last. Leave room for living costs, health care and surprises before deciding what’s free to spend.",
      hi: "कोई नहीं जानता कि ज़िंदगी का सफ़र कितना लंबा होगा। खर्च करने से पहले रहने के खर्च, इलाज और अचानक आने वाली ज़रूरतों के पैसे अलग रखिए।",
    },
  },
  {
    scene: "camp",
    title: { en: "What “zero” means", hi: "“ज़ीरो” का मतलब" },
    text: {
      en: "Perkins wants you to spend or give away your wealth during your lifetime. Every unused dollar cost time you could have spent with Dad.",
      hi: "पर्किन्स चाहते हैं कि आप अपनी कमाई जीते-जी खर्च करें या बाँट दें। जो रुपया काम नहीं आया, उसे कमाने में वह समय लगा जो आप पापा के साथ बिता सकते थे।",
    },
  },
  {
    scene: "balloon",
    title: { en: "Your turn", hi: "अब आपकी बारी" },
    text: {
      en: "What would you love to do with someone this year? Pick a day and download an event for your calendar.",
      hi: "इस साल आप किसी के साथ क्या करना चाहेंगे? एक दिन चुनिए और अपने कैलेंडर के लिए इवेंट डाउनलोड कीजिए।",
    },
  },
];

const dieWithZeroLessons: BookLesson[] = [
  {
    title: {
      en: "Collect experiences, not just money",
      hi: "सिर्फ़ पैसा नहीं, अनुभव जोड़िए",
    },
    idea: {
      en: "Money is only a tool. What stays with you is what you did, saw and felt, and who was with you.",
      hi: "पैसा सिर्फ़ एक साधन है। साथ रहता है वह जो आपने किया, देखा, महसूस किया, और कौन आपके साथ था।",
    },
    action: {
      en: "Write down three moments you never want to forget. Plan one more like them.",
      hi: "ऐसे तीन पल लिखिए जिन्हें आप कभी भूलना नहीं चाहते। वैसा एक और पल बनाने की योजना बनाइए।",
    },
  },
  {
    title: { en: "Start early", hi: "जल्दी शुरू कीजिए" },
    idea: {
      en: "A good memory keeps giving you joy for years. The earlier you make it, the longer you enjoy it.",
      hi: "एक अच्छी याद सालों तक खुशी देती है। जितनी जल्दी बनेगी, उतने लंबे समय तक साथ रहेगी।",
    },
    action: {
      en: "Do one small thing this month. It does not have to be costly.",
      hi: "इस महीने कोई एक छोटा काम कीजिए। महँगा होना ज़रूरी नहीं है।",
    },
  },
  {
    title: {
      en: "Do not work for money you will never use",
      hi: "ऐसे पैसे के लिए मत खपिए जो कभी काम न आए",
    },
    idea: {
      en: "Unused money is also unused time. You gave hours of your life to earn it.",
      hi: "जो पैसा आपके किसी काम न आया, उसे कमाने में लगा आपका समय भी बेकार गया। उसके लिए आपने अपनी ज़िंदगी के अनमोल घंटे दिए थे।",
    },
    action: {
      en: "Ask: what am I saving this for? Give every large saving a purpose.",
      hi: "खुद से पूछिए: मैं यह किस लिए बचा रहा हूँ? हर बड़ी बचत को एक मक़सद दीजिए।",
    },
  },
  {
    title: { en: "Protect yourself first", hi: "पहले अपनी सुरक्षा कीजिए" },
    idea: {
      en: "Nobody knows how long they will live. Insurance and a retirement income let you spend without fear.",
      hi: "कोई नहीं जानता कि वह कितना जिएगा। बीमा और रिटायरमेंट की आय हो तो बिना डर खर्च कर सकते हैं।",
    },
    action: {
      en: "Check your health cover, emergency fund and retirement plan.",
      hi: "अपना हेल्थ इंश्योरेंस, इमरजेंसी फ़ंड और रिटायरमेंट प्लान जाँचिए।",
    },
  },
  {
    title: {
      en: "Give while you can see the smile",
      hi: "तब दीजिए जब आप मुस्कान देख सकें",
    },
    idea: {
      en: "Help for your children or a good cause often matters more today than after you are gone.",
      hi: "बच्चों या किसी अच्छे काम की मदद अक्सर आज ज़्यादा काम आती है, आपके जाने के बाद नहीं।",
    },
    action: {
      en: "Think of one person your help could change this year.",
      hi: "एक ऐसे इंसान के बारे में सोचिए जिसकी ज़िंदगी इस साल आपकी मदद से बदल सकती है।",
    },
  },
  {
    title: { en: "Do not live on autopilot", hi: "बिना सोचे ज़िंदगी मत काटिए" },
    idea: {
      en: "Saving and spending both need thought. Your best balance changes as you grow older.",
      hi: "बचाना और खर्च करना, दोनों सोच-समझकर हों। उम्र के साथ सही संतुलन बदलता है।",
    },
    action: {
      en: "Once a year, check where your money and your time went.",
      hi: "साल में एक बार देखिए कि आपका पैसा और समय कहाँ गया।",
    },
  },
  {
    title: { en: "Life has seasons", hi: "ज़िंदगी के अपने मौसम होते हैं" },
    idea: {
      en: "Some joys need a young body. Some need small children at home. These seasons do not come back.",
      hi: "कुछ खुशियों के लिए जवान शरीर चाहिए, कुछ के लिए घर में छोटे बच्चे। ये मौसम लौटकर नहीं आते।",
    },
    action: {
      en: "Split your wishes into five-year boxes, and put each one where it fits.",
      hi: "अपनी इच्छाओं को पाँच-पाँच साल के खानों में बाँटिए और हर एक को सही खाने में रखिए।",
    },
  },
  {
    title: {
      en: "Know when enough is enough",
      hi: "पहचानिए कि कब काफ़ी हो गया",
    },
    idea: {
      en: "There comes a point to stop only growing your wealth and start using it, while you still have health.",
      hi: "एक समय आता है जब सिर्फ़ दौलत बढ़ाना छोड़कर, सेहत रहते उसे काम में लाना चाहिए।",
    },
    action: {
      en: "Write your “enough” number, and the age at which you want to start using it.",
      hi: "अपनी “काफ़ी है” वाली रकम लिखिए, और वह उम्र भी जब से आप उसे खर्च करना शुरू करेंगे।",
    },
  },
  {
    title: {
      en: "Be bold when you can recover",
      hi: "हिम्मत तब कीजिए जब सँभलने का समय हो",
    },
    idea: {
      en: "When you have little to lose and many years ahead, a sensible risk costs less.",
      hi: "जब खोने को कम हो और आगे कई साल हों, तब सोचा-समझा जोखिम कम भारी पड़ता है।",
    },
    action: {
      en: "Name one brave step you keep delaying. Take its smallest part this week.",
      hi: "कोई एक हिम्मत वाला कदम बताइए जिसे आप टाल रहे हैं। इस हफ़्ते उसका सबसे छोटा हिस्सा कीजिए।",
    },
  },
];

const dieWithZeroQuotes: Text[] = [
  {
    en: "In the end, the business of life is the acquisition of memories.",
    hi: "आख़िर में, ज़िंदगी का असली काम यादें कमाना है।",
  },
  {
    en: "The main idea here is that your life is the sum of your experiences.",
    hi: "मूल बात यह है कि आपकी ज़िंदगी आपके अनुभवों का जोड़ है।",
  },
  {
    en: "Dying with zero is not only about money: It’s also about time.",
    hi: "“ज़ीरो के साथ जाना” सिर्फ़ पैसे की बात नहीं है, यह समय की भी बात है।",
  },
  {
    en: "We all have to survive, but we all want to do much more than survive: We want to really live.",
    hi: "ज़िंदा रहना सबको है, पर हम सिर्फ़ ज़िंदा रहना नहीं चाहते। हम सच में जीना चाहते हैं।",
  },
  {
    en: "People who save tend to save too much for too late in their lives.",
    hi: "बचत करने वाले अक्सर बहुत ज़्यादा, और ज़िंदगी में बहुत देर के लिए बचाते हैं।",
  },
];

/** Add an entry here to publish another summary. */
export const books: Book[] = [
  {
    slug: "die-with-zero",
    title: "Die with Zero",
    author: "Bill Perkins",
    cover: "die-with-zero.png",
    art: "cover",
    hook: {
      en: "What if you saved enough for the trip, but waited too long to take it?",
      hi: "अगर आपने सफ़र के पैसे तो बचा लिए, पर जाने में बहुत देर कर दी तो?",
    },
    minutes: 2,
    source: "https://diewithzerobook.com/",
    plan: true,
    exercises: true,
    steps: dieWithZeroSteps,
    lessons: dieWithZeroLessons,
    quotes: dieWithZeroQuotes,
  },
];
