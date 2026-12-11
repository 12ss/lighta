// Generated from the Android PromptLibrary.kt — keep both in sync.
export const PRO_SUFFIX = " Strict requirements: photorealistic result indistinguishable from a real photograph; preserve the exact identity, facial features, expression, body shape, pose and composition; keep original framing and aspect ratio; keep natural skin texture with visible pores (no plastic or waxy skin); no added text, logos, watermarks, borders or extra people; no AI artifacts, warped hands or distorted geometry; clean edges, accurate perspective, realistic shadows that match the light direction; high dynamic range without halos; 8-bit banding-free gradients.";
export const PROMPT_CATEGORIES = [
{
 "id": "facesafe",
 "en": "Pro (face kept)",
 "ar": "احترافي (بدون تغيير الوجه)",
 "prompts": [
  {
   "id": "fs1",
   "en": "Full pro enhance (face kept)",
   "ar": "تحسين احترافي شامل (بدون تغيير الوجه)",
   "prompt": "Enhance this whole photo professionally: better light and color balance, clean sharp detail, tidy clothes with smooth natural fabric and no wrinkles or lint, neatly styled hair with flyaways tamed, groomed beard with clean natural edges, very slightly refined skin (keep pores and texture). Keep the person's face, identity, facial features, expression, skin tone, age and proportions exactly the same — do not change the face. Photorealistic, natural, high-end camera quality.",
   "engine": "edit"
  },
  {
   "id": "fs2",
   "en": "Clothes & outfit polish",
   "ar": "تحسين الملابس",
   "prompt": "Make the clothes look premium: remove wrinkles, creases, stains and lint, enrich fabric texture and color, fix the fit and collar so the outfit looks freshly pressed and tailored. Keep the person's face, identity, facial features, expression, skin tone, age and proportions exactly the same — do not change the face. Photorealistic, natural, high-end camera quality.",
   "engine": "edit"
  },
  {
   "id": "fs3",
   "en": "Hair & beard grooming",
   "ar": "تصفيف الشعر واللحية",
   "prompt": "Groom the hair and beard: neat professional styling, tame flyaways and frizz, even beard line and density, crisp natural edges, natural shine — keep the same hairstyle, length and color. Keep the person's face, identity, facial features, expression, skin tone, age and proportions exactly the same — do not change the face. Photorealistic, natural, high-end camera quality.",
   "engine": "edit"
  },
  {
   "id": "fs4",
   "en": "Subtle skin refine",
   "ar": "تحسين بشرة خفيف",
   "prompt": "Refine the skin only slightly: reduce temporary blemishes, redness, shine and dark circles a little, even the tone gently while keeping real pores, freckles, moles and texture. Keep the person's face, identity, facial features, expression, skin tone, age and proportions exactly the same — do not change the face. Photorealistic, natural, high-end camera quality.",
   "engine": "edit"
  },
  {
   "id": "fs5",
   "en": "Studio lighting",
   "ar": "إضاءة استوديو",
   "prompt": "Soft professional studio lighting: soft key light at 45 degrees, gentle fill, subtle rim light, natural catchlights",
   "engine": "relight"
  },
  {
   "id": "fs6",
   "en": "Golden hour light",
   "ar": "إضاءة الغروب الذهبية",
   "prompt": "Warm golden hour sunlight from the side, soft glow and gentle long shadows",
   "engine": "relight"
  },
  {
   "id": "fs7",
   "en": "Better camera angle",
   "ar": "زاوية تصوير أفضل",
   "prompt": "Improve the camera perspective: correct lens distortion and tilt, straighten verticals and horizon, slightly more flattering eye-level angle and composition, as if shot with an 85mm portrait lens. Keep the person's face, identity, facial features, expression, skin tone, age and proportions exactly the same — do not change the face. Photorealistic, natural, high-end camera quality.",
   "engine": "edit"
  },
  {
   "id": "fs8",
   "en": "Pro background blur",
   "ar": "تمويه خلفية احترافي",
   "prompt": "Give the photo a professional shallow depth of field: keep the person tack sharp and blur the background with smooth creamy bokeh like f/1.4, accurate edges around hair. Keep the person's face, identity, facial features, expression, skin tone, age and proportions exactly the same — do not change the face. Photorealistic, natural, high-end camera quality.",
   "engine": "edit"
  },
  {
   "id": "fs9",
   "en": "Clean background",
   "ar": "تنظيف الخلفية",
   "prompt": "Clean up the background: remove clutter, people, signs and distractions, keep the location recognizable and natural, matching lighting and perspective. Keep the person's face, identity, facial features, expression, skin tone, age and proportions exactly the same — do not change the face. Photorealistic, natural, high-end camera quality.",
   "engine": "edit"
  },
  {
   "id": "fs10",
   "en": "Fix exposure & color",
   "ar": "إصلاح التعريض والألوان",
   "prompt": "Fix exposure and white balance: recover blown highlights, open up shadows, neutral accurate colors, natural contrast, low noise — like a properly exposed RAW file edited by a pro. Keep the person's face, identity, facial features, expression, skin tone, age and proportions exactly the same — do not change the face. Photorealistic, natural, high-end camera quality.",
   "engine": "edit"
  },
  {
   "id": "fs11",
   "en": "Formal suit look",
   "ar": "مظهر رسمي ببدلة",
   "prompt": "Dress the person in a well-fitted dark formal suit with a crisp white shirt, matching the original pose, body shape, lighting and perspective. Keep the person's face, identity, facial features, expression, skin tone, age and proportions exactly the same — do not change the face. Photorealistic, natural, high-end camera quality.",
   "engine": "edit"
  },
  {
   "id": "fs12",
   "en": "Magazine cover quality",
   "ar": "جودة غلاف مجلة",
   "prompt": "Retouch to magazine-cover quality: perfect lighting, rich color grading, polished clothes and hair, subtle dodge and burn for depth, crisp eyes — still realistic. Keep the person's face, identity, facial features, expression, skin tone, age and proportions exactly the same — do not change the face. Photorealistic, natural, high-end camera quality.",
   "engine": "edit"
  },
  {
   "id": "fs13",
   "en": "Smile & eyes (natural)",
   "ar": "ابتسامة وعيون طبيعية",
   "prompt": "Make the eyes look slightly brighter and clearer and whiten teeth a little, keep the same natural expression and smile. Keep the person's face, identity, facial features, expression, skin tone, age and proportions exactly the same — do not change the face. Photorealistic, natural, high-end camera quality.",
   "engine": "edit"
  },
  {
   "id": "fs14",
   "en": "Sharpen & upscale look",
   "ar": "توضيح وكأنه 4K",
   "prompt": "Make the photo look like a 4K original: remove blur, noise and compression artifacts, recover fine detail in hair, eyes and fabric, crisp but natural. Keep the person's face, identity, facial features, expression, skin tone, age and proportions exactly the same — do not change the face. Photorealistic, natural, high-end camera quality.",
   "engine": "edit"
  }
 ]
},
 {
  "id": "enhance",
  "en": "Pro enhance",
  "ar": "تحسين احترافي",
  "prompts": [
   {
    "id": "e1",
    "en": "Magazine retouch",
    "ar": "تعديل مجلات",
    "prompt": "Retouch this photo to high-end magazine standard: balanced exposure, recovered highlights and lifted shadows, accurate white balance, rich but natural colors, micro-contrast and crisp detail, subtle dodge & burn to add depth.",
    "engine": "edit"
   },
   {
    "id": "e2",
    "en": "True-to-life colors",
    "ar": "ألوان طبيعية دقيقة",
    "prompt": "Correct the colors to look true to life: neutral white balance, remove color casts, natural skin tones, realistic greens and blues, gentle saturation, smooth tonal transitions.",
    "engine": "edit"
   },
   {
    "id": "e3",
    "en": "HDR natural",
    "ar": "HDR طبيعي",
    "prompt": "Give the photo a natural HDR look: expand dynamic range, reveal shadow and highlight detail, no halos, no over-saturation, realistic contrast like a high-end full-frame camera.",
    "engine": "edit"
   },
   {
    "id": "e4",
    "en": "Sharpen & denoise",
    "ar": "توضيح وإزالة تشويش",
    "prompt": "Remove noise and grain while preserving fine detail, sharpen edges cleanly like a professional lens, fix slight motion blur and compression artifacts.",
    "engine": "edit"
   },
   {
    "id": "e5",
    "en": "Fix low light",
    "ar": "إصلاح الإضاءة المنخفضة",
    "prompt": "This photo was taken in low light. Brighten it naturally as if shot with a large sensor and fast lens: clean shadows, low noise, natural colors, keep the night mood.",
    "engine": "edit"
   },
   {
    "id": "e6",
    "en": "Clean & minimal",
    "ar": "نظيف وبسيط",
    "prompt": "Clean up the image: remove distracting small objects, dust, stains and clutter, straighten lines, keep the scene natural and the main subject untouched.",
    "engine": "edit"
   }
  ]
 },
 {
  "id": "portrait",
  "en": "Portrait",
  "ar": "بورتريه",
  "prompts": [
   {
    "id": "p1",
    "en": "Natural skin retouch",
    "ar": "تنعيم بشرة طبيعي",
    "prompt": "Professional beauty retouch: even out skin tone, reduce blemishes, redness and under-eye circles, keep real skin texture and pores, brighten the eyes subtly, whiten teeth slightly. Do not change face shape.",
    "engine": "edit"
   },
   {
    "id": "p2",
    "en": "Studio headshot",
    "ar": "صورة شخصية استوديو",
    "prompt": "Turn this into a professional corporate headshot: soft key light with gentle fill, clean neutral gray backdrop with subtle vignette, crisp focus on the eyes, natural skin.",
    "engine": "edit"
   },
   {
    "id": "p3",
    "en": "Cinematic portrait",
    "ar": "بورتريه سينمائي",
    "prompt": "Cinematic portrait grade: soft directional window light, deep but detailed shadows, warm skin and teal shadows, shallow depth of field with creamy bokeh, filmic contrast.",
    "engine": "edit"
   },
   {
    "id": "p4",
    "en": "Rembrandt light",
    "ar": "إضاءة رامبرانت",
    "prompt": "Relight the face with classic Rembrandt lighting: key light 45 degrees from the side and above, small triangle of light on the shadow cheek, moody low-key background.",
    "engine": "relight"
   },
   {
    "id": "p5",
    "en": "Bokeh background",
    "ar": "خلفية ضبابية",
    "prompt": "Blur the background with realistic optical bokeh like an 85mm f/1.4 lens, accurate edge separation around hair, keep the subject perfectly sharp.",
    "engine": "edit"
   },
   {
    "id": "p6",
    "en": "Black & white fine art",
    "ar": "أبيض وأسود فني",
    "prompt": "Convert to a fine-art black and white portrait: rich tonal range, deep blacks, luminous skin, subtle grain, high micro-contrast on eyes and hair.",
    "engine": "edit"
   }
  ]
 },
 {
  "id": "landscape",
  "en": "Landscape",
  "ar": "طبيعة",
  "prompts": [
   {
    "id": "l1",
    "en": "Golden hour",
    "ar": "الساعة الذهبية",
    "prompt": "Transform the light to golden hour: low warm sun, long soft shadows, glowing highlights, warm atmosphere, keep the landscape exactly the same.",
    "engine": "relight"
   },
   {
    "id": "l2",
    "en": "Dramatic sky",
    "ar": "سماء درامية",
    "prompt": "Replace the sky with a dramatic, realistic sky with layered clouds that matches the scene's light direction and time of day; adjust the foreground light to match.",
    "engine": "edit"
   },
   {
    "id": "l3",
    "en": "Blue hour",
    "ar": "الساعة الزرقاء",
    "prompt": "Turn this into a blue hour scene: deep blue sky after sunset, warm artificial lights glowing, balanced exposure, calm mood.",
    "engine": "edit"
   },
   {
    "id": "l4",
    "en": "Remove haze",
    "ar": "إزالة الضباب",
    "prompt": "Remove atmospheric haze and smog, restore contrast and distant detail, natural colors, clear blue sky.",
    "engine": "edit"
   },
   {
    "id": "l5",
    "en": "Lush & vivid",
    "ar": "حيوي ونضر",
    "prompt": "Make nature look lush and vivid: rich greens, clear water, healthy foliage, polished but believable National Geographic look.",
    "engine": "edit"
   },
   {
    "id": "l6",
    "en": "Snowy winter",
    "ar": "شتاء ثلجي",
    "prompt": "Make this a snowy winter scene: fresh snow on the ground and surfaces, cold soft light, light snowfall, keep the same composition.",
    "engine": "edit"
   }
  ]
 },
 {
  "id": "product",
  "en": "Product",
  "ar": "منتجات",
  "prompts": [
   {
    "id": "pr1",
    "en": "White e-commerce",
    "ar": "خلفية بيضاء للمتاجر",
    "prompt": "Place the product on a pure white seamless background (RGB 255,255,255) with a soft natural contact shadow, studio lighting, accurate product colors, sharp edges. Keep the product identical.",
    "engine": "edit"
   },
   {
    "id": "pr2",
    "en": "Luxury dark",
    "ar": "فخم داكن",
    "prompt": "Luxury product shot: dark elegant background, controlled rim lighting that outlines the product, subtle reflections on a glossy black surface, premium advertising look.",
    "engine": "edit"
   },
   {
    "id": "pr3",
    "en": "Lifestyle scene",
    "ar": "مشهد واقعي",
    "prompt": "Place the product in a tasteful lifestyle scene on a natural wood table with soft morning window light and blurred cozy interior, realistic scale and shadows.",
    "engine": "edit"
   },
   {
    "id": "pr4",
    "en": "Pastel studio",
    "ar": "استوديو باستيل",
    "prompt": "Modern product photo with a pastel color backdrop and geometric podium, soft diffuse light, clean shadows, trendy social-media style.",
    "engine": "edit"
   },
   {
    "id": "pr5",
    "en": "Water splash",
    "ar": "رذاذ ماء",
    "prompt": "Add a dynamic fresh water splash around the product with frozen droplets, high-speed flash look, clean background, keep the product untouched.",
    "engine": "edit"
   },
   {
    "id": "pr6",
    "en": "Remove reflections",
    "ar": "إزالة الانعكاسات",
    "prompt": "Remove unwanted reflections, fingerprints and dust from the product surface, keep the material, labels and text exactly accurate.",
    "engine": "edit"
   }
  ]
 },
 {
  "id": "food",
  "en": "Food",
  "ar": "طعام",
  "prompts": [
   {
    "id": "f1",
    "en": "Appetizing",
    "ar": "شهي",
    "prompt": "Make the food look irresistible: fresh vibrant colors, glistening highlights, appetizing warm tones, soft side light from a window, shallow depth of field.",
    "engine": "edit"
   },
   {
    "id": "f2",
    "en": "Dark moody food",
    "ar": "طعام داكن فني",
    "prompt": "Dark and moody food photography: low-key lighting from one side, deep shadows, rich textures, rustic dark background, editorial cookbook style.",
    "engine": "edit"
   },
   {
    "id": "f3",
    "en": "Bright & airy",
    "ar": "مشرق ومنعش",
    "prompt": "Bright and airy food style: high-key white background, soft diffused daylight, clean fresh colors, light shadows.",
    "engine": "edit"
   },
   {
    "id": "f4",
    "en": "Add steam",
    "ar": "إضافة بخار",
    "prompt": "Add subtle realistic steam rising from the hot food, backlit softly, keep everything else identical.",
    "engine": "edit"
   }
  ]
 },
 {
  "id": "cinematic",
  "en": "Cinematic & film",
  "ar": "سينمائي وأفلام",
  "prompts": [
   {
    "id": "c1",
    "en": "Teal & orange",
    "ar": "تيل وبرتقالي",
    "prompt": "Hollywood blockbuster color grade: teal shadows and warm orange skin tones, high contrast with soft highlight roll-off, anamorphic feel.",
    "engine": "edit"
   },
   {
    "id": "c2",
    "en": "Kodak Portra film",
    "ar": "فيلم كوداك بورترا",
    "prompt": "Emulate Kodak Portra 400 film: soft warm pastel tones, gentle contrast, creamy skin, fine organic grain, slightly lifted blacks.",
    "engine": "edit"
   },
   {
    "id": "c3",
    "en": "Fuji film",
    "ar": "فيلم فوجي",
    "prompt": "Emulate Fujifilm classic chrome: muted colors, cool greens, deep cyan-blue skies, firm contrast, subtle grain.",
    "engine": "edit"
   },
   {
    "id": "c4",
    "en": "Neo-noir night",
    "ar": "ليل نيو-نوار",
    "prompt": "Neo-noir night grade: wet reflective streets, neon magenta and cyan light, deep blacks, light haze and glow around lights.",
    "engine": "edit"
   },
   {
    "id": "c5",
    "en": "Vintage 70s",
    "ar": "عتيق السبعينات",
    "prompt": "1970s vintage photo look: warm faded colors, soft contrast, slight light leaks, film grain, gentle vignette.",
    "engine": "edit"
   },
   {
    "id": "c6",
    "en": "Moody desaturated",
    "ar": "هادئ قليل التشبع",
    "prompt": "Moody desaturated grade: cool muted palette, crushed but detailed shadows, soft fog, melancholic atmosphere.",
    "engine": "edit"
   }
  ]
 },
 {
  "id": "lighting",
  "en": "Relight",
  "ar": "إعادة الإضاءة",
  "prompts": [
   {
    "id": "r1",
    "en": "Soft studio",
    "ar": "استوديو ناعم",
    "prompt": "soft large softbox key light from the front-left with gentle fill, clean professional studio lighting",
    "engine": "relight"
   },
   {
    "id": "r2",
    "en": "Sunset backlight",
    "ar": "إضاءة غروب خلفية",
    "prompt": "warm sunset backlight creating a glowing golden rim around the subject, soft warm fill on the front",
    "engine": "relight"
   },
   {
    "id": "r3",
    "en": "Neon city",
    "ar": "نيون المدينة",
    "prompt": "pink and cyan neon lights from both sides, cyberpunk city night ambience",
    "engine": "relight"
   },
   {
    "id": "r4",
    "en": "Window light",
    "ar": "ضوء النافذة",
    "prompt": "soft natural window light from the side, gentle falloff into shadow, calm indoor daylight",
    "engine": "relight"
   },
   {
    "id": "r5",
    "en": "Dramatic spotlight",
    "ar": "إضاءة مسرحية",
    "prompt": "single hard spotlight from above, dramatic theatrical shadows, dark surroundings",
    "engine": "relight"
   },
   {
    "id": "r6",
    "en": "Overcast soft",
    "ar": "غائم ناعم",
    "prompt": "even soft overcast daylight, no harsh shadows, flattering natural light",
    "engine": "relight"
   }
  ]
 },
 {
  "id": "background",
  "en": "Background",
  "ar": "الخلفية",
  "prompts": [
   {
    "id": "b1",
    "en": "Studio gray",
    "ar": "رمادي استوديو",
    "prompt": "Replace the background with a seamless medium-gray studio backdrop with a soft gradient and gentle vignette. Keep the subject, hair edges and lighting identical.",
    "engine": "edit"
   },
   {
    "id": "b2",
    "en": "Blurred city",
    "ar": "مدينة ضبابية",
    "prompt": "Replace the background with a softly blurred modern city street at golden hour with bokeh lights, matching perspective and light direction.",
    "engine": "edit"
   },
   {
    "id": "b3",
    "en": "Nature park",
    "ar": "حديقة طبيعية",
    "prompt": "Replace the background with a green park with soft blurred trees and dappled sunlight, realistic depth of field and matching light.",
    "engine": "edit"
   },
   {
    "id": "b4",
    "en": "Office interior",
    "ar": "مكتب حديث",
    "prompt": "Replace the background with a bright modern office interior, softly blurred, professional and clean, matching perspective.",
    "engine": "edit"
   },
   {
    "id": "b5",
    "en": "Beach sunset",
    "ar": "شاطئ وقت الغروب",
    "prompt": "Replace the background with a tropical beach at sunset, softly blurred, warm light wrapping the subject realistically.",
    "engine": "edit"
   },
   {
    "id": "b6",
    "en": "Remove people behind",
    "ar": "إزالة الأشخاص بالخلفية",
    "prompt": "Remove all people and distracting objects from the background and fill naturally with matching scenery; keep the main subject untouched.",
    "engine": "edit"
   }
  ]
 },
 {
  "id": "restore",
  "en": "Restore",
  "ar": "ترميم",
  "prompts": [
   {
    "id": "rs1",
    "en": "Restore old photo",
    "ar": "ترميم صورة قديمة",
    "prompt": "Restore this old photograph: remove scratches, dust, tears, stains and fading, fix contrast, recover detail and sharpness, keep it faithful to the original.",
    "engine": "edit"
   },
   {
    "id": "rs2",
    "en": "Colorize",
    "ar": "تلوين",
    "prompt": "Colorize this black and white photo with historically plausible, natural colors; realistic skin tones, fabrics and environment.",
    "engine": "edit"
   },
   {
    "id": "rs3",
    "en": "Fix blur",
    "ar": "إصلاح الضبابية",
    "prompt": "Deblur and sharpen this photo, recover facial detail and text legibility without inventing new features.",
    "engine": "edit"
   },
   {
    "id": "rs4",
    "en": "Remove JPEG artifacts",
    "ar": "إزالة تشوهات الضغط",
    "prompt": "Remove JPEG blocking, banding and compression artifacts, smooth gradients, restore clean detail.",
    "engine": "edit"
   }
  ]
 },
 {
  "id": "fashion",
  "en": "Fashion & social",
  "ar": "أزياء وسوشيال",
  "prompts": [
   {
    "id": "fs1",
    "en": "Editorial fashion",
    "ar": "أزياء تحريرية",
    "prompt": "High-fashion editorial look: polished skin, refined color palette, glossy magazine finish, strong but flattering contrast.",
    "engine": "edit"
   },
   {
    "id": "fs2",
    "en": "Instagram glow",
    "ar": "توهج إنستغرام",
    "prompt": "Bright, warm Instagram-ready look: soft glow on highlights, clean whites, slightly lifted shadows, flattering skin.",
    "engine": "edit"
   },
   {
    "id": "fs3",
    "en": "Wrinkle-free clothes",
    "ar": "ملابس بدون تجاعيد",
    "prompt": "Remove wrinkles and lint from the clothes, make fabric look freshly pressed, keep colors, patterns and fit identical.",
    "engine": "edit"
   },
   {
    "id": "fs4",
    "en": "Change outfit color",
    "ar": "تغيير لون الملابس",
    "prompt": "Change the color of the main outfit to deep navy blue with realistic fabric shading and folds; keep everything else identical.",
    "engine": "edit"
   }
  ]
 },
 {
  "id": "realestate",
  "en": "Real estate",
  "ar": "عقارات",
  "prompts": [
   {
    "id": "re1",
    "en": "Bright interior",
    "ar": "داخلي مشرق",
    "prompt": "Professional real-estate interior edit: bright even exposure, window views balanced (no blown windows), neutral white walls, straight vertical lines.",
    "engine": "edit"
   },
   {
    "id": "re2",
    "en": "Twilight exterior",
    "ar": "واجهة وقت الغسق",
    "prompt": "Convert this exterior to a twilight shot: deep blue sky, warm glowing interior lights in all windows, inviting mood.",
    "engine": "edit"
   },
   {
    "id": "re3",
    "en": "Green lawn & blue sky",
    "ar": "عشب أخضر وسماء زرقاء",
    "prompt": "Make the lawn lush green and the sky clear blue with soft clouds, keep the building identical.",
    "engine": "edit"
   },
   {
    "id": "re4",
    "en": "Declutter room",
    "ar": "ترتيب الغرفة",
    "prompt": "Remove clutter, cables and personal items from the room, keep furniture, architecture and light identical.",
    "engine": "edit"
   }
  ]
 }
];
