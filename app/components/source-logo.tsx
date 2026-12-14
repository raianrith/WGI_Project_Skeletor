export function SourceMark({ name }: { name: string }) {
  const key = keysFor(name)[0];
  if (!key) return null;
  if (key === "microsoft") {
    return (
      <g>
        <rect x="1" y="1" width="10" height="10" fill="#F25022" />
        <rect x="13" y="1" width="10" height="10" fill="#7FBA00" />
        <rect x="1" y="13" width="10" height="10" fill="#00A4EF" />
        <rect x="13" y="13" width="10" height="10" fill="#FFB900" />
      </g>
    );
  }
  if (key === "frog") {
    return (
      <g>
        <ellipse cx="12" cy="14.5" rx="6.5" ry="5.2" fill="#7CB518" />
        <circle cx="7.2" cy="8.2" r="3.1" fill="#7CB518" />
        <circle cx="16.8" cy="8.2" r="3.1" fill="#7CB518" />
        <circle cx="7.2" cy="8.2" r="1.25" fill="#14200c" />
        <circle cx="16.8" cy="8.2" r="1.25" fill="#14200c" />
      </g>
    );
  }
  const mark = marks[key as keyof typeof marks];
  if (!mark) return null;
  return <path fill={mark.fill} d={mark.d} />;
}

export function SourceLogo({ name }: { name: string }) {
  const keys = keysFor(name);
  if (keys.length === 0) return null;
  return (
    <span className="source-logos">
      {keys.map((key) => <BrandLogo key={key} brand={key} />)}
    </span>
  );
}

const extraBrands = ["microsoft", "frog", "youtube", "shopify", "woo", "lucky", "facebook", "instagram", "reddit", "quora", "nrich", "podcast", "llm", "sheet", "spark"] as const;

type Brand = keyof typeof marks | (typeof extraBrands)[number];

function keysFor(name: string) {
  const text = name.toLowerCase();
  const keys: Brand[] = [];
  if (text.includes("tag manager")) keys.push("gtm");
  if (text.includes("search console")) keys.push("gsc");
  if (text.includes("ga4") || text.includes("analytics")) keys.push("ga4");
  if (text.includes("youtube")) keys.push("youtube");
  if (text.includes("google ads")) keys.push("googleads");
  if (text.includes("linkedin")) keys.push("linkedin");
  if (text.includes("microsoft") || text.includes("bing")) keys.push("microsoft");
  if (text.includes("hubspot")) keys.push("hubspot");
  if (text.includes("shopify")) keys.push("shopify");
  if (text.includes("woo")) keys.push("woo");
  if (text.includes("lucky")) keys.push("lucky");
  if (text.includes("semrush")) keys.push("semrush");
  if (text.includes("screaming") || /\bfrog\b/.test(text)) keys.push("frog");
  if (text.includes("facebook")) keys.push("facebook");
  if (text.includes("instagram")) keys.push("instagram");
  if (text.includes("reddit")) keys.push("reddit");
  if (text.includes("quora")) keys.push("quora");
  if (text.includes("n.rich")) keys.push("nrich");
  if (text.includes("podcast")) keys.push("podcast");
  if (text.includes("llm")) keys.push("llm");
  if (text.includes("projection")) keys.push("sheet");
  if (text.includes("sparktoro")) keys.push("spark");
  if (/\bmeta\b/.test(text)) keys.push("meta");
  return keys;
}

function BrandLogo({ brand }: { brand: Brand }) {
  if (brand === "microsoft") return <MicrosoftLogo />;
  if (brand === "frog") return <FrogLogo />;
  if (brand === "youtube") return <YouTubeLogo />;
  if (brand === "shopify") return <BagLogo fill="#96BF48" />;
  if (brand === "woo") return <LetterLogo fill="#7F54B3" letter="W" />;
  if (brand === "lucky") return <DotLogo fill="#F89C1C" />;
  if (brand === "facebook") return <LetterLogo fill="#0866FF" letter="f" />;
  if (brand === "instagram") return <CameraLogo />;
  if (brand === "reddit") return <DotLogo fill="#FF4500" />;
  if (brand === "quora") return <LetterLogo fill="#B92B27" letter="Q" />;
  if (brand === "nrich") return <LetterLogo fill="#5B4DFF" letter="N" />;
  if (brand === "podcast") return <PodcastLogo />;
  if (brand === "llm") return <LetterLogo fill="#0E8F86" letter="L" />;
  if (brand === "sheet") return <SheetLogo />;
  if (brand === "spark") return <DotLogo fill="#14B8A6" />;
  const mark = marks[brand as keyof typeof marks];
  if (!mark) return null;
  return (
    <svg className="source-logo" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path fill={mark.fill} d={mark.d} />
    </svg>
  );
}

const marks = {
googleads: { fill: "#4285F4", d: "M3.9998 22.9291C1.7908 22.9291 0 21.1383 0 18.9293s1.7908-3.9998 3.9998-3.9998 3.9998 1.7908 3.9998 3.9998-1.7908 3.9998-3.9998 3.9998zm19.4643-6.0004L15.4632 3.072C14.3586 1.1587 11.9121.5028 9.9988 1.6074S7.4295 5.1585 8.5341 7.0718l8.0009 13.8567c1.1046 1.9133 3.5511 2.5679 5.4644 1.4646 1.9134-1.1046 2.568-3.5511 1.4647-5.4644zM7.5137 4.8438L1.5645 15.1484A4.5 4.5 0 0 1 4 14.4297c2.5597-.0075 4.6248 2.1585 4.4941 4.7148l3.2168-5.5723-3.6094-6.25c-.4499-.7793-.6322-1.6394-.5878-2.4784z" },
  ga4: { fill: "#E37400", d: "M22.84 2.9982v17.9987c.0086 1.6473-1.3197 2.9897-2.967 2.9984a2.9808 2.9808 0 01-.3677-.0208c-1.528-.226-2.6477-1.5558-2.6105-3.1V3.1204c-.0369-1.5458 1.0856-2.8762 2.6157-3.1 1.6361-.1915 3.1178.9796 3.3093 2.6158.014.1201.0208.241.0202.3619zM4.1326 18.0548c-1.6417 0-2.9726 1.331-2.9726 2.9726C1.16 22.6691 2.4909 24 4.1326 24s2.9726-1.3309 2.9726-2.9726-1.331-2.9726-2.9726-2.9726zm7.8728-9.0098c-.0171 0-.0342 0-.0513.0003-1.6495.0904-2.9293 1.474-2.891 3.1256v7.9846c0 2.167.9535 3.4825 2.3505 3.763 1.6118.3266 3.1832-.7152 3.5098-2.327.04-.1974.06-.3983.0593-.5998v-8.9585c.003-1.6474-1.33-2.9852-2.9773-2.9882z" },
  gsc: { fill: "#458CF5", d: "M8.548 1.156L6.832 2.872v1.682h1.716zm0 3.398v.035H6.832v-.035H3.386L0 7.844v3.577h2.826V8.94c0-.525.429-.954.954-.954h16.476c.525 0 .954.43.954.954v2.48h2.754V7.844l-3.386-3.29H17.3v.035h-1.717v-.035zm7.035 0H17.3V2.872l-1.717-1.716zM8.679 1.188V2.84h6.773V1.188zm11.471 7.07a.834.834 0 00-.132.01l-.543.002c-5.216.014-10.432-.008-15.648.01-.435-.063-.794.436-.716.883v2.264h17.812c-.016-.888.045-1.782-.034-2.666-.104-.342-.427-.502-.739-.502zm-15.422.634a.689.698 0 01.689.698.689.698 0 01-.689.697.689.698 0 01-.688-.697.689.698 0 01.688-.698zm2.134 0a.689.698 0 01.689.698.689.698 0 01-.689.697.689.698 0 01-.688-.697.689.698 0 01.688-.698zM.036 11.645v9.156c0 1.05.858 1.908 1.907 1.908h.883V11.645zm21.174 0v11.064h.882c1.05 0 1.908-.858 1.908-1.908v-9.156zM4.057 13.133v6.85h6.137v-6.85zm13.243.021v3.777l-1.708.977-1.708-.977v-3.758a4.006 4.006 0 000 7.23v2.441h3.457v-2.442a4.006 4.006 0 00-.041-7.248zm-13.243 8.26v1.43h7.925v-1.43z" },
  linkedin: { fill: "#0A66C2", d: "M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" },
  hubspot: { fill: "#FF7A59", d: "M18.164 7.93V5.084a2.198 2.198 0 001.267-1.978v-.067A2.2 2.2 0 0017.238.845h-.067a2.2 2.2 0 00-2.193 2.193v.067a2.196 2.196 0 001.252 1.973l.013.006v2.852a6.22 6.22 0 00-2.969 1.31l.012-.01-7.828-6.095A2.497 2.497 0 104.3 4.656l-.012.006 7.697 5.991a6.176 6.176 0 00-1.038 3.446c0 1.343.425 2.588 1.147 3.607l-.013-.02-2.342 2.343a1.968 1.968 0 00-.58-.095h-.002a2.033 2.033 0 102.033 2.033 1.978 1.978 0 00-.1-.595l.005.014 2.317-2.317a6.247 6.247 0 104.782-11.134l-.036-.005zm-.964 9.378a3.206 3.206 0 113.215-3.207v.002a3.206 3.206 0 01-3.207 3.207z" },
  semrush: { fill: "#FF642D", d: "M20.698 11.911c0 .444-.226.516-.79.516-.596 0-.706-.1-.77-.554-.118-1.152-.896-2.13-2.201-2.24-.418-.034-.518-.19-.518-.706 0-.48.074-.708.446-.708 2.265.01 3.833 1.832 3.833 3.69v.002zm3.3 0c0-3.456-2.338-7.11-7.74-7.11H5.52c-.218 0-.354.11-.354.31 0 .109.082.209.156.26.388.31.97.654 1.73 1.036.743.372 1.323.616 1.903.852.246.1.336.208.336.344 0 .19-.136.308-.4.308H.372c-.254 0-.372.164-.372.326 0 .136.044.254.162.372.69.726 1.796 1.596 3.4 2.604 1.466.91 2.98 1.74 4.533 2.492.236.11.308.236.308.372-.008.154-.126.28-.4.28H4.1c-.216 0-.344.12-.344.3 0 .1.08.226.19.326.888.808 2.311 1.688 4.207 2.494 2.53 1.08 5.094 1.721 7.98 1.721 5.465 0 7.867-4.087 7.867-7.289l-.002.002zm-7.133 5.104c-2.794 0-5.132-2.276-5.132-5.114 0-2.794 2.33-5.04 5.132-5.04 2.863 0 5.111 2.24 5.111 5.04a5.086 5.086 0 0 1-5.111 5.114z" },
  meta: { fill: "#0467DF", d: "M6.915 4.03c-1.968 0-3.683 1.28-4.871 3.113C.704 9.208 0 11.883 0 14.449c0 .706.07 1.369.21 1.973a6.624 6.624 0 0 0 .265.86 5.297 5.297 0 0 0 .371.761c.696 1.159 1.818 1.927 3.593 1.927 1.497 0 2.633-.671 3.965-2.444.76-1.012 1.144-1.626 2.663-4.32l.756-1.339.186-.325c.061.1.121.196.183.3l2.152 3.595c.724 1.21 1.665 2.556 2.47 3.314 1.046.987 1.992 1.22 3.06 1.22 1.075 0 1.876-.355 2.455-.843a3.743 3.743 0 0 0 .81-.973c.542-.939.861-2.127.861-3.745 0-2.72-.681-5.357-2.084-7.45-1.282-1.912-2.957-2.93-4.716-2.93-1.047 0-2.088.467-3.053 1.308-.652.57-1.257 1.29-1.82 2.05-.69-.875-1.335-1.547-1.958-2.056-1.182-.966-2.315-1.303-3.454-1.303zm10.16 2.053c1.147 0 2.188.758 2.992 1.999 1.132 1.748 1.647 4.195 1.647 6.4 0 1.548-.368 2.9-1.839 2.9-.58 0-1.027-.23-1.664-1.004-.496-.601-1.343-1.878-2.832-4.358l-.617-1.028a44.908 44.908 0 0 0-1.255-1.98c.07-.109.141-.224.211-.327 1.12-1.667 2.118-2.602 3.358-2.602zm-10.201.553c1.265 0 2.058.791 2.675 1.446.307.327.737.871 1.234 1.579l-1.02 1.566c-.757 1.163-1.882 3.017-2.837 4.338-1.191 1.649-1.81 1.817-2.486 1.817-.524 0-1.038-.237-1.383-.794-.263-.426-.464-1.13-.464-2.046 0-2.221.63-4.535 1.66-6.088.454-.687.964-1.226 1.533-1.533a2.264 2.264 0 0 1 1.088-.285z" },
  gtm: { fill: "#246FDB", d: "M12.003 0a3 3 0 0 0-2.121 5.121l6.865 6.865-4.446 4.541 1.745 1.836a3.432 3.432 0 0 1 .7.739l.012.011-.001.002a3.432 3.432 0 0 1 .609 1.953 3.432 3.432 0 0 1-.09.78l7.75-7.647c.031-.029.067-.05.098-.08.023-.023.038-.052.06-.076a2.994 2.994 0 0 0-.06-4.166l-9-9A2.99 2.99 0 0 0 12.003 0zM8.63 2.133L.88 9.809a2.998 2.998 0 0 0 0 4.238l7.7 7.75a3.432 3.432 0 0 1-.077-.729 3.432 3.432 0 0 1 3.431-3.431 3.432 3.432 0 0 1 .826.101l-5.523-5.81 4.371-4.373-2.08-2.08c-.903-.904-1.193-2.183-.898-3.342zm3.304 16.004a2.932 2.932 0 0 0-2.931 2.931A2.932 2.932 0 0 0 11.934 24a2.932 2.932 0 0 0 2.932-2.932 2.932 2.932 0 0 0-2.932-2.931z" },
};

function LetterLogo({ fill, letter }: { fill: string; letter: string }) {
  return (
    <svg className="source-logo" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <rect width="24" height="24" rx="6" fill={fill} />
      <text x="12" y="16.5" textAnchor="middle" fill="#ffffff" fontSize="13" fontWeight="700">{letter}</text>
    </svg>
  );
}

function DotLogo({ fill }: { fill: string }) {
  return (
    <svg className="source-logo" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <rect width="24" height="24" rx="6" fill={fill} />
      <circle cx="12" cy="12" r="4.2" fill="#ffffff" />
    </svg>
  );
}

function BagLogo({ fill }: { fill: string }) {
  return (
    <svg className="source-logo" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <rect width="24" height="24" rx="6" fill={fill} />
      <path d="M8 10h8l-.8 8H8.8L8 10z" fill="#ffffff" />
      <path d="M10 10a2 2 0 0 1 4 0" fill="none" stroke="#ffffff" strokeWidth="1.6" />
    </svg>
  );
}

function YouTubeLogo() {
  return (
    <svg className="source-logo" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <rect width="24" height="24" rx="6" fill="#FF0000" />
      <path d="M10 8.2v7.6L17 12 10 8.2z" fill="#ffffff" />
    </svg>
  );
}

function CameraLogo() {
  return (
    <svg className="source-logo" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <rect width="24" height="24" rx="6" fill="#E1306C" />
      <rect x="6" y="6" width="12" height="12" rx="3.5" fill="none" stroke="#ffffff" strokeWidth="1.6" />
      <circle cx="12" cy="12" r="2.4" fill="none" stroke="#ffffff" strokeWidth="1.6" />
    </svg>
  );
}

function PodcastLogo() {
  return (
    <svg className="source-logo" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <rect width="24" height="24" rx="6" fill="#872EC4" />
      <path d="M8 12a4 4 0 0 1 8 0" fill="none" stroke="#ffffff" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M5.5 12a6.5 6.5 0 0 1 13 0" fill="none" stroke="#ffffff" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="12" cy="12" r="1.3" fill="#ffffff" />
    </svg>
  );
}

function SheetLogo() {
  return (
    <svg className="source-logo" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <rect width="24" height="24" rx="6" fill="#0F9D58" />
      <path d="M7 7h10v10H7z" fill="none" stroke="#ffffff" strokeWidth="1.4" />
      <path d="M7 11h10M7 14.5h10M11 7v10" stroke="#ffffff" strokeWidth="1.2" />
    </svg>
  );
}

function MicrosoftLogo() {
  return (
    <svg className="source-logo" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <rect x="1" y="1" width="10" height="10" fill="#F25022" />
      <rect x="13" y="1" width="10" height="10" fill="#7FBA00" />
      <rect x="1" y="13" width="10" height="10" fill="#00A4EF" />
      <rect x="13" y="13" width="10" height="10" fill="#FFB900" />
    </svg>
  );
}

function FrogLogo() {
  return (
    <svg className="source-logo" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <ellipse cx="12" cy="14.5" rx="6.5" ry="5.2" fill="#7CB518" />
      <circle cx="7.2" cy="8.2" r="3.1" fill="#7CB518" />
      <circle cx="16.8" cy="8.2" r="3.1" fill="#7CB518" />
      <circle cx="7.2" cy="8.2" r="1.25" fill="#14200c" />
      <circle cx="16.8" cy="8.2" r="1.25" fill="#14200c" />
    </svg>
  );
}
