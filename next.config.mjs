/** @type {import('next').NextConfig} */
const nextConfig = {
  async rewrites() {
    // /streamer/... atidaro tą patį (keš'intą) pagrindinį puslapį, o langą atidaro naršyklė pagal adresą.
    // Taip kiekvienas naujas adresas nekelia naujo serverio generavimo ir nežadina duomenų bazės.
    return [{ source: "/streamer/:platform/:name", destination: "/" }];
  },
};

export default nextConfig;
