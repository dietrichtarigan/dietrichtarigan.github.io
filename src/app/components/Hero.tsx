import profileImage from "../../imports/WhatsApp_Image_2026-04-13_at_4.19.05_PM.jpeg";
import { useContent } from "../content/useContent";

export default function Hero() {
  const { hero } = useContent();

  const handleDownloadCV = () => {
    window.open(hero.cvUrl, '_blank');
  };

  return (
    <section className="min-h-screen flex items-center pt-20">
      <div className="max-w-7xl mx-auto px-6 py-20">
        <div className="grid md:grid-cols-2 gap-12 items-center">
          <div>
            <h1 className="text-4xl md:text-5xl text-gray-900 dark:text-gray-50 mb-6" style={{ lineHeight: '1.15', letterSpacing: '-0.025em' }}>
              {hero.headline}
            </h1>

            <p className="text-lg text-gray-700 dark:text-gray-300 mb-10" style={{ lineHeight: '1.7' }}>
              {hero.body}
            </p>

            <div className="flex gap-4">
              <a
                href="#research"
                className="px-6 py-3 bg-[#1e3a8a] text-white rounded-md hover:bg-[#1e40af] transition-colors"
              >
                View Research
              </a>
              <button
                onClick={handleDownloadCV}
                className="px-6 py-3 border-2 border-gray-900 dark:border-gray-100 text-gray-900 dark:text-gray-100 rounded-md hover:bg-gray-50 dark:hover:bg-gray-900 transition-colors"
              >
                Download CV
              </button>
            </div>
          </div>

          <div className="flex justify-center md:justify-end">
            <div className="w-80 h-80 rounded-lg overflow-hidden border border-gray-200 dark:border-gray-700 shadow-sm">
              <img
                src={profileImage}
                alt="Dietrich Pepalem Tarigan"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
