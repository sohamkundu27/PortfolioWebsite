# Soham Kundu Portfolio

A modern, responsive portfolio website built with Next.js, TypeScript, and Tailwind CSS. Features server-side rendering (SSR), SEO optimization, and consent-based Microsoft Clarity analytics.

## 🚀 Features

- **Next.js 14** with App Router
- **TypeScript** for type safety
- **Tailwind CSS** for styling
- **Server-Side Rendering (SSR)** for better SEO
- **Microsoft Clarity** analytics after opt-in
- **Responsive Design** for all devices
- **SEO Optimized** with meta tags and Open Graph
- **Smooth Scrolling** navigation
- **Interactive Components** with hover effects

## 📁 Project Structure

```
src/
├── app/
│   ├── layout.tsx          # Root layout with consent-based analytics loader
│   ├── page.tsx            # Main page component
│   └── globals.css         # Global styles
├── components/
│   ├── ui/                 # Reusable UI components
│   │   ├── button.tsx
│   │   ├── card.tsx
│   │   └── badge.tsx
│   ├── sections/           # Page sections
│   │   ├── Header.tsx
│   │   ├── Hero.tsx
│   │   ├── About.tsx
│   │   ├── Awards.tsx
│   │   ├── Experience.tsx
│   │   ├── Skills.tsx
│   │   ├── PortfolioSection.tsx
│   │   ├── Contact.tsx
│   │   └── Footer.tsx
│   └── Portfolio.tsx       # Main portfolio component
├── hooks/
└── lib/
    └── utils.ts           # Utility functions
```

## 🛠️ Technologies Used

- **Framework**: Next.js 14
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **UI Components**: Radix UI
- **Icons**: Lucide React
- **Analytics**: Microsoft Clarity
- **Deployment**: Vercel

## 🚀 Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn

## 📦 Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint

### Updating the drone EKF presentation

The presentation viewer uses unchanged PNG exports from Microsoft PowerPoint so
fonts, equations, tables, and image placement match the original slides.

1. Open `PDpresentation.pptx` in the project root in Microsoft PowerPoint. Keep
   `docs/drone-range-ekf-presentation.pptx` in sync as the versioned source.
2. Choose **File → Export → PNG → Save Every Slide**, with width **3200** and
   height **1800**.
3. Import the exported folder:

   ```bash
   npm run convert-pptx -- --images /path/to/exported-slides
   ```

The converter copies the PNG bytes unchanged, extracts slide text for accessibility,
and records SHA-256 hashes in the presentation manifest. Run `npm run convert-pptx`
without arguments to verify those hashes and rebuild the HTML. It uses the root
PowerPoint when present, otherwise the versioned copy in `docs/`. If the source deck
changes, it requires a fresh native export. Commit the generated viewer, manifest,
and `public/presentations/drone-range-ekf/slides/` together.

## 🎨 Customization

### Colors

The primary color scheme uses `#1261A0` (blue). Update this in the components and CSS variables.

### Content

- Update personal information in each section component
- Replace images in the `public/assets/` directory
- Modify the resume PDF in `public/SohamKunduResume.pdf`

### SEO

Update metadata in:

- `src/app/layout.tsx` (global metadata)
- `src/app/page.tsx` (page-specific metadata)

## 📊 Analytics

The homepage and slide viewer share the consent-gated bootstrap in
`public/analytics/clarity.js`. It runs on `sohamkundu.dev` and
`www.sohamkundu.dev`, so development and deployment previews do not pollute
production reports. Clarity stays off until visitors opt in, and visitors can
withdraw consent using the footer's **Analytics preferences**.

Use Clarity's built-in Dashboard, Heatmaps, and Recordings for visitor and
session metrics, sources, engagement, devices, geography, and click insights.
In **Smart events**, look for `project_*`, `experience_*`, `social_*`,
`nav_*`, `replay_*`, `timeline_scrub`, and `section_view_*`. A section view
means the section was visible in the central viewport for at least one second,
once per page load. Custom payloads are fixed action names or public content
IDs; the integration does not use Clarity's Identify API.

Before launch, enable **Consent Mode** in Clarity's Setup settings and review
the project's **Masking** settings and team access. Verify a consenting test
session from the live domain shows up in Recordings and Smart events, and
confirm the email controls are masked. Review the site's analytics disclosure
against your privacy requirements before publishing.

## 🚀 Deployment

### Vercel (Recommended)

1. Push your code to GitHub
2. Connect your repository to Vercel
3. Deploy automatically

### Manual Deployment

```bash
npm run build
npm run start
```

## 📄 License

This project is licensed under the MIT License.

## 👤 Author

**Soham Kundu**

- Email: sohamkundu2704@gmail.com
- GitHub: [@sohamkundu27](https://github.com/sohamkundu27)
- LinkedIn: [sohamkundu27](https://linkedin.com/in/sohamkundu27)
