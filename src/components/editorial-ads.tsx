// Shared async script. React deduplicates the same async src across placements.
export function EditorialAds(){
 if(new URL(process.env.NEXT_PUBLIC_SITE_URL||"http://localhost").hostname!=="namaeworld.com")return null;
 return <script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-1665298088778498" crossOrigin="anonymous"/>;
}