/**
 * Real photography used on the public site. Every file in /public/photos is a
 * Pexels photo under the Pexels License (free commercial use, no attribution
 * required): https://www.pexels.com/license/
 *
 * Rules for using these:
 * - Photos illustrate a niche or a kind of person. Never caption a stock face
 *   with a name, a quote, a follower count or a "verified" mark: that would
 *   present a stranger as a real Creefi user.
 * - `source` is the licence record. Keep it when replacing a file.
 */
export interface Photo {
  src: string;
  alt: string;
  /** CSS object-position: where the subject sits, so crops keep it in frame. */
  focus?: string;
  source: string;
}

const pexels = (slug: string) => `https://www.pexels.com/photo/${slug}/`;

/** One photo per directory category, keyed by category slug. */
export const CATEGORY_PHOTOS: Record<string, Photo> = {
  "food-restaurants": {
    src: "/photos/cat-food.jpg",
    alt: "A plate of papdi chaat topped with sev and pomegranate",
    source: pexels("delicious-indian-street-food-pani-puri-34270741"),
  },
  "fashion-beauty": {
    src: "/photos/cat-fashion.jpg",
    alt: "A woman in a checked saree with silver jewellery",
    focus: "50% 30%",
    source: pexels("photo-of-a-woman-wearing-sari-dress-2723623"),
  },
  travel: {
    src: "/photos/cat-travel.jpg",
    alt: "A traveller with a camera and backpack at a valley viewpoint",
    focus: "70% 40%",
    source: pexels("a-man-with-a-camera-at-a-tourist-spot-with-a-scenic-view-5104346"),
  },
  "fitness-health": {
    src: "/photos/cat-fitness.jpg",
    alt: "A man training in a gym",
    focus: "50% 25%",
    source: pexels("man-practising-at-the-gym-18501537"),
  },
  "tech-gadgets": {
    src: "/photos/cat-tech.jpg",
    alt: "A phone on a gimbal recording a video in a living room",
    source: pexels("a-mobile-phone-on-a-tripod-8359967"),
  },
  finance: {
    src: "/photos/cat-finance.jpg",
    alt: "Stock charts on a phone and a tablet",
    source: pexels("man-looking-at-the-stock-charts-on-the-phone-and-tablet-17781647"),
  },
  "comedy-entertainment": {
    src: "/photos/cat-comedy.jpg",
    alt: "Three friends laughing together outdoors",
    focus: "50% 30%",
    source: pexels("group-of-friends-on-a-path-in-park-20139554"),
  },
  gaming: {
    src: "/photos/cat-gaming.jpg",
    alt: "A gamer in a headset lit by a blue screen",
    focus: "40% 50%",
    source: pexels("man-playing-pc-game-with-headphones-15367435"),
  },
  "parenting-family": {
    src: "/photos/cat-parenting.jpg",
    alt: "A smiling mother holding her baby",
    focus: "50% 35%",
    source: pexels("a-woman-holding-her-little-daughter-and-smiling-20253474"),
  },
  education: {
    src: "/photos/cat-education.jpg",
    alt: "A teacher with students in a classroom",
    source: pexels("teacher-standing-among-young-boys-in-shirts-22616347"),
  },
  "regional-vernacular": {
    src: "/photos/cat-regional.jpg",
    alt: "A yellow Ambassador taxi on a busy Kolkata street",
    focus: "50% 65%",
    source: pexels("vintage-yellow-taxi-on-busy-kolkata-street-41383587"),
  },
  "b2b-professional": {
    src: "/photos/cat-b2b.jpg",
    alt: "A team reviewing charts on laptops",
    source: pexels("business-people-working-together-in-front-of-their-laptops-7651734"),
  },
};

export const PHOTOS = {
  brandMerchant: {
    src: "/photos/brand-merchant.jpg",
    alt: "A smiling shop owner among shelves of folded fabric",
    focus: "70% 40%",
    source: pexels("colorful-fabric-shop-with-smiling-merchant-40841168"),
  },
  creatorRinglight: {
    src: "/photos/creator-ringlight.jpg",
    alt: "A creator recording a video in front of a ring light",
    focus: "60% 35%",
    source: pexels("smiling-ethnic-woman-recording-video-on-smartphone-6347558"),
  },
  aboutShopkeeper: {
    src: "/photos/about-shopkeeper.jpg",
    alt: "A shopkeeper behind the counter of a neighbourhood store",
    focus: "45% 35%",
    source: pexels("man-working-in-store-26861411"),
  },
  howBrandStall: {
    src: "/photos/how-brand-stall.jpg",
    alt: "A shop owner at the counter of a small roadside stall",
    focus: "50% 50%",
    source: pexels("man-sitting-inside-a-store-13326556"),
  },
  howCreatorStreet: {
    src: "/photos/how-creator-street.jpg",
    alt: "A creator setting up a phone on a tripod outdoors",
    focus: "50% 30%",
    source: pexels("smiling-ethnic-woman-recording-video-on-smartphone-7243203"),
  },
  verifyRinglight: {
    src: "/photos/verify-ringlight.jpg",
    alt: "A phone framed by a ring light, recording a video",
    focus: "45% 45%",
    source: pexels("a-woman-video-recording-herself-using-a-cellphone-camera-12432832"),
  },
} satisfies Record<string, Photo>;
