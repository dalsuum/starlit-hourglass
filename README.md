# starlit-hourglass

**သဲနာရီ · Starlit Hourglass**

A one-hour sand timer with a Burmese interface. Tilt a phone to steer the sand, turn it upside down to reverse the flow, or place it on its side to stop it. The sky, dunes, glass, and falling grains are drawn with Canvas 2D. The app uses local assets and requires no build step.

## အသုံးပြုနည်း

- ဖုန်းကို မတ်မတ်ကိုင်ပြီး ညာဘက်အပေါ်က **ဖုန်းလှည့်စနစ်** ကို ဖွင့်ပါ။ ခွင့်ပြုချက်တောင်းရင် **Allow** ကို နှိပ်ပါ။
- ဖုန်းကို ဘေးတိုက်ထားရင်ဖြစ်ဖြစ်၊ မျက်နှာပြင်ကို အပေါ်မော့ပြီး စားပွဲပေါ်မှာ ချထားရင်ဖြစ်ဖြစ် သဲစီးတာ ရပ်ပါမယ်။
- သဲအပြည့် တစ်ဖက်ကနေ တစ်ဖက်ကို ကျဖို့ တစ်နာရီ ကြာပါတယ်။ ၁၅ မိနစ်ကြာပြီးမှ ပြန်လှန်ရင် ကျပြီးသားသဲက ၁၅ မိနစ်ကြာ ပြန်ကျပါမယ်။
- ဖုန်းလှည့်စနစ် မသုံးချင်ရင် သဲနာရီကို လက်နဲ့ဖိဆွဲလှည့်ပါ။ **ပြန်လှန်** က သဲစီးတဲ့ဘက်ကို ပြောင်းပေးပြီး **ပြန်စ** က တစ်နာရီ အစကနေ ပြန်စပေးပါတယ်။

## Run locally

From the repository root, run the following command with Python 3.

```sh
python3 -m http.server 8000 --directory dist
```

Open [localhost](http://localhost:8000). For phone testing, serve the contents of `dist/` over HTTPS and open the page directly in a mobile browser. A device that does not provide orientation data can still use dragging, tapping, and the three buttons.

| Keyboard | Action |
| --- | --- |
| Space | Pause or resume |
| F | Flip the hourglass |
| R | Reset to a full hour |
| Arrow keys with the glass focused | Rotate by a quarter turn |

Timing uses elapsed milliseconds. While a browser is suspended, the timer accounts for elapsed time using the last known position. It cannot detect turns made while sensor events are suspended. Sensor readings are processed on the device.

## Test

Run `node tests/timing.cjs` with Node.js. The tests simulate full transfers in each direction, partial flips, pauses, elapsed time after suspension, and common phone orientations.

## Fonts

The bundled DM Sans and Noto Myanmar subsets use the SIL Open Font License. The notices are in [DM-OFL.txt](dist/type/DM-OFL.txt) and [Noto-OFL.txt](dist/type/Noto-OFL.txt).
