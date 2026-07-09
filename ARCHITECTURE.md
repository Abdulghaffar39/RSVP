# EventRSVP — Kya Ho Raha Hai, Kaise, Aur Kahan (Full Technical Breakdown)

Ye document poori app ka **har hissa** explain karta hai: website kya karti hai, har
technology ka asal kaam kya hai, AWS ki har service kya kar rahi hai, aur har folder
mein kya hai. `README.md` mein quick-reference hai — is file mein depth hai.

**Live website:** https://d3evdxuslofpf3.cloudfront.net
**Live API:** https://hndqr0pvsc.execute-api.us-east-1.amazonaws.com

---

## 1. Website kya karti hai (feature walkthrough)

EventRSVP ek event-planning app hai — do tarah ke log use karte hain:

**Organizer** (event banane wala, login required):
1. Sign up / login karta hai (email + password)
2. Dashboard par apne saare events dekhta hai — kitne guests aaye, kitni baar page dekha gaya
3. Naya event banata hai: title, date, location (map preview ke saath), cover image, RSVP
   deadline, max guest limit, custom sawal (jaise "dietary restrictions?")
4. Event ka shareable link milta hai — wahi link guests ko bhejta hai
5. Guest list dekhta hai: kaun aa raha hai (yes/no/maybe/waitlist), search/filter kar sakta
   hai, CSV export kar sakta hai, reminder email bhej sakta hai
6. Settings mein apna naam/password change kar sakta hai

**Guest** (RSVP karne wala, koi login nahi chahiye):
1. Organizer ka bheja hua link kholta hai — event ka poora detail dikhta hai
2. Yes / No / Maybe select karta hai, plus-one bata sakta hai, custom sawalon ke jawab deta
   hai
3. Submit karne ke baad confirmation page milta hai — Google Calendar / Outlook / Apple
   Calendar mein event add karne ka button
4. Agar event full ho chuka hai (max guests), automatically **waitlist** par chala jata hai

Home page par bhi ek "Upcoming Events" section hai jo saare public events dikhata hai —
koi bhi visitor bina login kiye events browse kar sakta hai.

---

## 2. Ek request poori tarah kaise chalti hai (step by step)

Jab koi banda **https://d3evdxuslofpf3.cloudfront.net** kholta hai:

```
1. Browser CloudFront (d3evdxuslofpf3.cloudfront.net) ko request bhejta hai
2. CloudFront ke paas file cached hai ya nahi check karta hai
   - Cached hai → seedha wahi se de deta hai (bohot fast)
   - Nahi hai → S3 bucket (eventrsvp-frontend-abdulghaffar) se file laata hai
3. Browser ko HTML + CSS + JavaScript milta hai — ye ek "static" website hai,
   iske peeche koi live server nahi chal raha (Next.js server nahi hai, sirf files hain)
4. Browser JavaScript chalata hai — React app load hota hai
5. Jab user login karta hai ya dashboard kholta hai, JavaScript seedha
   API Gateway (hndqr0pvsc.execute-api.us-east-1.amazonaws.com) ko fetch() request bhejta hai,
   saath mein Authorization header mein JWT token (agar login hai)
6. API Gateway request ko Lambda function (eventrsvp-api) tak forward karta hai
7. Lambda ke andar poora Express app chal raha hai — route match hota hai
   (jaise POST /events)
8. Express route Prisma ke through RDS (MySQL) se data padhta/likhta hai,
   ya DynamoDB (view counts) ya S3 (image upload URL) ko call karta hai
9. Response wapas Lambda → API Gateway → browser tak jata hai
10. React us response se page update kar deta hai (bina page reload kiye)
```

Yehi wajah hai ke isay "serverless" architecture kehte hain — koi ek machine 24/7 chalti
nahi rehti. Lambda sirf tab chalta hai jab koi request aati hai.

---

## 3. Frontend — har technology ka kaam

Folder: `frontend/`

| Technology | Kya kaam kar rahi hai |
|---|---|
| **Next.js 16** | Poora React app banane/organize karne ka framework. Yahan iska **App Router** use ho raha hai, aur `output: "export"` setting ki wajah se ye ek normal live server nahi banata — sirf plain HTML/CSS/JS files generate karta hai (jaisa ek purani website hoti thi), jo S3 par host ho sakti hain. |
| **React 19** | Actual UI banane ki library — buttons, forms, pages sab React components hain jo browser mein render hote hain. |
| **TypeScript** | JavaScript hi hai, bas ismein "types" bhi likhte hain (jaise `name: string`) — isse coding ke waqt hi galtiyan pakdi jaati hain, runtime tak nahi pahunchti. |
| **Tailwind CSS v4** | Styling ka tarika — CSS classes seedha HTML mein likhte hain (`className="rounded-xl bg-accent"`), alag `.css` file nahi likhni parti har cheez ke liye. |
| **next-themes** | Dark mode / light mode switch karne ka chhota tool — user ki pasand `localStorage` mein yaad rakhta hai. |
| **lucide-react** | Icons ki library (calendar, users, map-pin waghera jo pure app mein dikhte hain) |
| **clsx** | Chhota helper — conditionally CSS classes jodne ke liye (jaise "agar active hai to ye extra class lagao") |
| **Custom API client** (`lib/api-client.ts`) | Har backend call yahan se guzarti hai — ye khud check karta hai ke login token available hai to Authorization header mein daal do, aur agar backend error de to usay samajh kar dikhaye |
| **Auth Context** (`lib/auth-context.tsx`) | Poori app mein "user login hai ya nahi" ki state yaad rakhta hai — login/logout hote hi sab jagah update ho jata hai |

### Frontend folder structure

```
frontend/
├── src/
│   ├── app/              ← har folder ek PAGE hai (Next.js ka rule)
│   │   ├── page.tsx           → homepage (/)
│   │   ├── login/              → /login
│   │   ├── signup/             → /signup
│   │   ├── dashboard/          → /dashboard (organizer ka area, login required)
│   │   │   ├── events/new/     → naya event banane ka form
│   │   │   ├── events/edit/    → event edit karna
│   │   │   ├── events/guests/  → guest list
│   │   │   └── settings/       → profile settings
│   │   └── e/                  → public event page (/e?slug=...) aur confirmation
│   ├── components/        ← reusable UI tukde (Button, Card, EventForm, RsvpForm waghera)
│   ├── lib/                ← non-UI logic (api-client, auth-context, utils, calendar links)
│   └── globals.css         ← Tailwind ka setup + color theme (light/dark)
├── public/                 ← images/icons jo seedha serve hote hain (favicon waghera)
├── node_modules/           ← saari installed libraries (npm install se aati hain)
├── out/                    ← ⭐ YE ASAL DEPLOYABLE WEBSITE HAI
└── package.json            ← project ki dependencies aur scripts ki list
```

**`out/` folder** — sabse zaroori: jab `npm run build` chalate hain, Next.js poori app ko
plain HTML/CSS/JS files mein badal kar isi folder mein daal deta hai. Yehi folder
**hoobahoo** S3 bucket (`eventrsvp-frontend-abdulghaffar`) mein upload hota hai
(`aws s3 sync out/ s3://...`). Jab bhi code change karo, dobara build karo to `out/`
naya ban jata hai, aur dobara S3 par upload karna padta hai — warna live site purani hi
rahegi.

---

## 4. Backend — har technology ka kaam

Folder: `backend/`

| Technology | Kya kaam kar rahi hai |
|---|---|
| **Node.js + TypeScript** | Backend JavaScript mein likha hai (TypeScript ke saath, same wajah jo frontend mein thi) |
| **Express 5** | Web server framework — ye decide karta hai ke `POST /events` aane par kaunsa function chalega, `GET /events/public` par kaunsa. Har route iske through define hai. |
| **serverless-http** | Ek chhota adapter — AWS Lambda "events" bhejta hai (Express requests nahi samajhta), ye tool un events ko Express ki language mein badal deta hai, taake wahi Express code Lambda ke andar bhi chal sake bina kuch badle. |
| **Prisma ORM** | MySQL database se baat karne ka tarika — SQL likhne ke bajaye JavaScript jaisa code likhte hain (`db.event.create(...)`), Prisma khud SQL bana kar RDS ko bhejta hai. `prisma/schema.prisma` file mein poora data structure define hai. |
| **jsonwebtoken (JWT)** | Login hone ke baad ek "token" banata hai jo user ki pehchaan hoti hai — har request ke saath ye token bhejna padta hai taake pata chale "kaun request kar raha hai". Koi session database nahi chahiye isse. |
| **bcryptjs** | Password ko hash (encrypt jaisa) karta hai — database mein kabhi asli password save nahi hota, sirf uska hash. Login ke waqt naya hash bana kar match karta hai. |
| **zod** | Har request ka data check karta hai (jaise "email sahi format mein hai ya nahi") — galat data database tak pahunchne hi nahi deta |
| **cors** | Security rule — sirf humari apni website (`FRONTEND_URL` mein likhi hui) ko backend call karne deta hai, kisi aur random website ko nahi |
| **Resend** | Asli emails bhejne ki service (RSVP confirmation, reminders). Agar iski API key set nahi hai, emails sirf console mein print ho jaati hain (crash nahi hota) |
| **AWS SDK v3** | Amazon ki apni library jisse code seedha DynamoDB aur S3 se baat kar sakta hai |

### Backend folder structure

```
backend/
├── src/
│   ├── app.ts              ← Express app ka setup (CORS, routes, error handling)
│   ├── server.ts            ← LOCAL testing ke liye entry point (npm run dev isse chalata hai)
│   ├── lambda.ts             ← AWS Lambda ke liye entry point (deploy hote waqt yehi chalta hai)
│   ├── routes/               ← har file ek group of API endpoints hai
│   │   ├── auth.routes.ts        → /auth/signup, /auth/login, /auth/me
│   │   ├── events.routes.ts      → /events/* (create, list, RSVP, guest list)
│   │   ├── guests.routes.ts      → /guests/* (status change, delete, calendar file)
│   │   └── uploads.routes.ts     → /uploads/presign (S3 upload URL banana)
│   ├── middleware/
│   │   └── auth.middleware.ts    → check karta hai "JWT token valid hai ya nahi"
│   └── lib/                  ← shared helper functions
│       ├── db.ts                 → Prisma client (MySQL connection)
│       ├── dynamo.ts              → DynamoDB read/write (view counters)
│       ├── s3.ts                  → S3 presigned upload URL banana
│       ├── jwt.ts                 → token banana/check karna
│       ├── email.ts                → Resend se email bhejna
│       ├── calendar.ts             → Google/Outlook links + .ics file banana
│       └── validation.ts           → zod se data check karne ke rules
├── prisma/
│   ├── schema.prisma          → database ka structure (User, Event, Guest, waghera tables)
│   └── seed.ts                 → demo data dalne ka script (npm run db:seed)
├── dist/                      ← ⭐ COMPILED CODE (TypeScript → plain JavaScript)
├── node_modules/               ← saari installed libraries
├── lambda.zip                  ← ⭐ ASAL DEPLOYABLE PACKAGE (Lambda par upload hoti hai)
└── serverless.yml               ← (is project mein use nahi ho raha, manual deploy kiya hai)
```

**`dist/` folder** — jab `npm run build` chalate ho, TypeScript code (`src/*.ts`) compile
hokar plain JavaScript (`dist/*.js`) ban jata hai — kyunke Lambda seedha TypeScript nahi
chala sakta, usay JavaScript hi chahiye.

**`lambda.zip`** — ye woh file hai jo AWS Lambda console mein upload hoti hai. Isme hota
hai: `dist/` (compiled code) + `node_modules/` (sirf production dependencies, dev tools
jaise TypeScript/tsx nahi) + `package.json`. Jab bhi backend code change karo, naya zip
banana padta hai aur dobara Lambda par upload karna padta hai.

---

## 5. AWS — har service ka kaam (real, live resource names ke saath)

| AWS Service | Resource ka naam | Kya kaam kar raha hai |
|---|---|---|
| **Amazon RDS** | `eventrsvp-db` (MySQL 8) | Asal database — Users, Events, Guests, custom questions/answers sab yahan save hote hain. Ye ek "traditional" relational database hai, jaisa Excel sheets connected ho aapas mein (event ka `organizerId` User table ki id se link hai). |
| **DynamoDB** | `eventrsvp-event-views` | Sirf ek chhoti si cheez track karta hai: har event ko kitni baar dekha gaya. Isay alag DynamoDB mein rakha gaya hai (RDS mein nahi) kyunke ye bohot fast, bohot simple lookups hain (`eventId → count`) — RDS par baar baar ye likhna slow/expensive hota. |
| **AWS Lambda** | `eventrsvp-api` | Poora backend code yahan chalta hai. Koi server "on" nahi rehta — jab bhi koi request aati hai, AWS khud-ba-khud is code ko chala deta hai, kaam khatam hone ke baad band ho jata hai. Isi wajah se paisa sirf actual use ka lagta hai. |
| **API Gateway** | `eventrsvp-api` (HTTP API) | Backend ka "darwaza" — internet se aane wali har request pehle yahan aati hai, phir Lambda ko forward hoti hai. Ye hi CORS bhi handle karta hai (kaun website humein call kar sakti hai). |
| **Amazon S3** | `eventrsvp-uploads-dev` | Guests/organizers ke upload kiye hue cover images yahan save hoti hain. Browser seedha yahan upload karta hai (backend se guzare bina) — isse Lambda par load kam padta hai. |
| **Amazon S3** | `eventrsvp-frontend-abdulghaffar` | Poori website ki files (HTML/CSS/JS) yahan padi hain — `frontend/out` folder ka content |
| **CloudFront** | `d1e9zkj7ap4vxv.cloudfront.net` | Cover images ko duniya bhar mein tez speed se dikhane wala CDN — bucket khud private hai, sirf CloudFront usay padh sakta hai |
| **CloudFront** | `d3evdxuslofpf3.cloudfront.net` | **Ye aapki live website hai** — frontend S3 bucket ke saamne laga hua CDN, tez loading + HTTPS ke liye |
| **IAM Role** | `eventrsvp-lambda-role` | Permissions ka set — Lambda ko batata hai "tum sirf DynamoDB ki is table aur S3 ke is bucket ko touch kar sakte ho, aur kuch nahi" (security ke liye zaroori) |

### Data teen jagah kyun bata hua hai?

- **RDS (MySQL)** → "important", related data jise sahi rehna zaroori hai (agar Event delete
  ho to uske Guests bhi delete hone chahiye — ye "relations" sirf SQL database mein aasan
  hoti hain)
- **DynamoDB** → "disposable", high-frequency data (view counts) — agar ye kabhi galat ho
  bhi jaye to koi bada masla nahi, bas ek number hai
- **S3** → files/images — database mein images save karna bohot inefficient hota hai,
  isliye sirf image ka **URL** database mein save hota hai, asal image S3 mein padi hoti hai

---

## 6. Security kaise kaam karti hai

1. Password kabhi plain text mein save nahi hota — `bcrypt` se hash hota hai
2. Login hone par ek JWT token milta hai jo 30 din tak valid rehta hai
3. Har protected request (jaise "create event") ke saath ye token bhejna zaroori hai —
   `auth.middleware.ts` check karta hai token asli hai ya nahi
4. Cover image bucket (`eventrsvp-uploads-dev`) mein sirf `covers/` folder public hai —
   baaki bucket private hai
5. Frontend bucket bilkul private hai — sirf CloudFront (OAC ke through) usay padh sakta
   hai, koi seedha internet se access nahi kar sakta

---

## 7. Agar kal koi cheez badalni ho

- **Frontend mein koi change:** code badlo → `npm run build` → `aws s3 sync out/ s3://eventrsvp-frontend-abdulghaffar --delete`
- **Backend mein koi change:** code badlo → nayi `lambda.zip` banao → `aws lambda update-function-code --function-name eventrsvp-api --zip-file fileb://lambda.zip`
- **Database structure badalna:** `prisma/schema.prisma` edit karo → `npm run db:push`
