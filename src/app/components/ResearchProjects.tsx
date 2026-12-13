import { useContent } from "../content/useContent";
import { Formula } from "../lib/text";
import { RecordingMark, useLightbox, type Plate } from "./Lightbox";
import Study from "./Study";

const media = (file: string) => `${import.meta.env.BASE_URL}media/research/${file}`;

const PLATES: Record<string, Plate> = {
  domains: {
    src: media("skyrmion-bubble-domains.jpg"),
    alt: "Simulated stripe-to-bubble magnetic domain texture in an Au/Fe3GaTe2 interface, MuMax3",
    caption: "Stripe-to-bubble domain texture in an Au/Fe₃GaTe₂ film, simulated in MuMax3. White is up, black is down.",
  },
  loop: {
    src: media("fgat-hysteresis-plot.png"),
    alt: "FGaT M–H hysteresis loop from a MuMax3 simulation, coercive field about 450 mT",
    caption: "Simulated M–H loop for FGaT with 2 μm lateral size. The extracted coercive field is about 450 mT.",
  },
  benchmark: {
    src: media("benchmark-all-materials.png"),
    alt: "Grid of twelve simulated hysteresis loops for reference magnetic materials",
    caption:
      "Validation benchmark: literature parameters for Co, Fe, Ni, FePt, FGaT, MnSi (B20), FGT, CGT and interfacial-DMI multilayers, run through the same pipeline before the FGaT studies.",
  },
  capsule: {
    src: media("skyrmion-capsule-nucleation.gif"),
    alt: "Animation of domains nucleating in a capsule-shaped FGaT geometry",
    caption: "Domain nucleation in a confined capsule geometry, used to probe edge effects on bubble formation.",
    pixelated: true,
  },
  mnsi: {
    src: media("mnsi-b20-poster.webp"),
    video: media("mnsi-b20-domains.mp4"),
    alt: "Recording of helical stripe domains in MnSi evolving under field",
    caption:
      "MnSi, a B20 chiral magnet: bulk-DMI helical and conical stripes evolving under field. A classic skyrmion-lattice host.",
  },
  ptco: {
    src: media("ptcoalox-idmi-poster.webp"),
    video: media("ptcoalox-idmi-domains.mp4"),
    alt: "Recording of in-plane magnetisation rotating in a Pt/Co/AlOx multilayer",
    caption:
      "Pt/Co/AlOx multilayer: in-plane texture rotating under an applied field, used to validate the interfacial-DMI implementation.",
  },
  sweep: {
    src: media("fgat-sweep-poster.png"),
    video: media("fgat-hysteresis-loop.mp4"),
    alt: "Recording of FGaT magnetisation switching during a field sweep",
    caption:
      "FGaT magnetisation sweep: the applied field is cycled across saturation, showing abrupt switching at the coercive field.",
  },
};

const ORDER = Object.keys(PLATES);

export default function ResearchProjects() {
  const { researchThesis: thesis, researchStudies } = useContent();
  const { open, viewer } = useLightbox(ORDER.map((id) => PLATES[id]));

  const figure = (id: string, frame: string, fit = "object-cover") => {
    const plate = PLATES[id];
    const number = ORDER.indexOf(id) + 1;
    return (
      <figure>
        <button
          type="button"
          onClick={() => open(number - 1)}
          aria-label={`Enlarge figure ${number}`}
          className={`group relative block w-full cursor-zoom-in overflow-hidden bg-white ${frame}`}
        >
          <img
            src={plate.src}
            alt={plate.alt}
            loading="lazy"
            decoding="async"
            className={`h-full w-full ${fit} ${plate.pixelated ? "[image-rendering:pixelated]" : ""}`}
          />
          {plate.video && <RecordingMark compact />}
        </button>
        <figcaption className="mt-3 max-w-[38rem] text-sm leading-relaxed text-ink-soft">
          <span className="font-semibold text-ink">Fig. {number}.</span> <Formula>{plate.caption}</Formula>
        </figcaption>
      </figure>
    );
  };

  return (
    <section id="research" className="bg-wash">
      <div className="wrap section">
        <h2 className="max-w-[60rem] text-[clamp(2.25rem,5.4vw,4.5rem)] leading-[1.02] tracking-[-0.035em]">
          <Formula>{thesis.title}</Formula>
        </h2>
        <p className="mt-6 leading-relaxed text-ink-soft">
          {thesis.badge}
          <br />
          {thesis.supervisors}
        </p>

        <div className="mt-14 grid gap-x-12 gap-y-12 lg:grid-cols-12">
          <div className="lg:col-span-7">{figure("domains", "aspect-square")}</div>
          <div className="lg:col-span-5">
            <p className="prose-copy">
              <Formula>{thesis.intro}</Formula>
            </p>
            <h3 className="mt-10 text-xl tracking-[-0.01em]">What I have found so far</h3>
            <ul className="mt-4 border-t border-line">
              {thesis.statusChallenges.map((item, i) => (
                <li key={i} className="border-b border-line py-4 leading-relaxed">
                  <Formula>{item}</Formula>
                </li>
              ))}
            </ul>
            <p className="mt-6 text-sm leading-relaxed text-ink-soft">{thesis.tags.join(", ")}</p>
          </div>
        </div>

        <div className="mt-16 grid gap-x-12 gap-y-12 lg:grid-cols-12">
          <div className="lg:col-span-7">{figure("loop", "aspect-[1932/760] p-2", "object-contain")}</div>
          <div className="lg:col-span-5">{figure("benchmark", "aspect-[5/3] p-2", "object-contain")}</div>
        </div>

        <div className="mt-20 grid gap-x-12 gap-y-8 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <h3 className="text-2xl leading-tight tracking-[-0.02em]">Checking the solver first</h3>
            <p className="prose-copy mt-4">
              <Formula>{thesis.benchmarkIntro}</Formula>
            </p>
          </div>
          <div className="grid grid-cols-2 gap-x-6 gap-y-10 lg:col-span-8 lg:grid-cols-4">
            {figure("capsule", "aspect-[1/2] !bg-[#808080]", "object-contain")}
            {figure("mnsi", "aspect-[1/2]")}
            {figure("ptco", "aspect-[1/2]")}
            {figure("sweep", "aspect-[1/2]")}
          </div>
        </div>

        {researchStudies.map((study) => (
          <Study key={study.id} study={study} />
        ))}
      </div>
      {viewer}
    </section>
  );
}
