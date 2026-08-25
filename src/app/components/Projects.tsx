import { useState } from "react";
import kerrImage from "../../imports/image-1.png";
import ivMeasurementImage from "../../imports/image-2.png";
import fetMeasurementImage from "../../imports/image-3.png";
import doublePendulumImage from "../../imports/image.png";
import iotHealthImage1 from "../../imports/image-4.png";
import iotHealthImage2 from "../../imports/iot-health-2.jpeg";
import tempControlImage1 from "../../imports/image-5.jpg";
import tempControlImage2 from "../../imports/image-6.png";
import tempControlImage3 from "../../imports/image-7.png";
import { useContent } from "../content/useContent";

// Project photos live as static imports (not admin-editable — swapping
// them means replacing a file in the repo), keyed by the imageKey/imageKeys
// each project in content.json points at.
const IMAGES: Record<string, string> = {
  kerr: kerrImage,
  iv: ivMeasurementImage,
  fet: fetMeasurementImage,
  pendulum: doublePendulumImage,
  iotHealth1: iotHealthImage1,
  iotHealth2: iotHealthImage2,
  tempControl1: tempControlImage1,
  tempControl2: tempControlImage2,
  tempControl3: tempControlImage3,
};

type ProjectData = {
  title: string;
  description: string;
  tags: string[];
  imageKey?: string;
  imageKeys?: string[];
  links: { label: string; url: string }[];
};

export default function Projects() {
  const { projects } = useContent();
  const [expandedProjects, setExpandedProjects] = useState<Record<string, boolean>>({});
  const previewLength = 520;

  const getPreviewText = (text: string) => {
    if (text.length <= previewLength) return text;

    const sliced = text.slice(0, previewLength);
    const lastSpaceIndex = sliced.lastIndexOf(" ");
    const safeCut = lastSpaceIndex > 0 ? lastSpaceIndex : previewLength;
    return `${sliced.slice(0, safeCut)}...`;
  };

  const toggleProjectDescription = (key: string) => {
    setExpandedProjects((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const renderProjects = (items: ProjectData[], keyPrefix: string) => (
    <div className="space-y-8">
      {items.map((project, index) => {
        const key = `${keyPrefix}-${index}`;
        const image = project.imageKey ? IMAGES[project.imageKey] : undefined;
        const images = project.imageKeys?.map((k) => IMAGES[k]).filter(Boolean) as string[] | undefined;

        return (
            <div key={key} className="bg-white dark:bg-gray-900/60 p-8 rounded-lg border border-gray-200 dark:border-gray-800 hover:border-gray-300 dark:hover:border-gray-700 transition-colors">
              {/** Images */}
              {image && (
                <div className="mb-6 rounded-lg overflow-hidden border border-gray-200 dark:border-gray-800">
                  <img
                    src={image}
                    alt={project.title}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-52 md:h-64 object-contain bg-gray-50 dark:bg-gray-800"
                  />
                </div>
              )}

              {images && images.length > 0 && (
                <div className="mb-6">
                  {images.length === 1 && (
                    <div className="rounded-lg overflow-hidden border border-gray-200 dark:border-gray-800">
                      <img
                        src={images[0]}
                        alt={`${project.title} - Image 1`}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-52 md:h-64 object-contain bg-gray-50 dark:bg-gray-800"
                      />
                    </div>
                  )}
                  {images.length === 2 && (
                    <div className="grid md:grid-cols-2 gap-4">
                      {images.map((img, imgIndex) => (
                        <div key={imgIndex} className="rounded-lg overflow-hidden border border-gray-200 dark:border-gray-800">
                          <img
                            src={img}
                            alt={`${project.title} - Image ${imgIndex + 1}`}
                            loading="lazy"
                            decoding="async"
                            className="w-full h-40 md:h-48 object-contain bg-gray-50 dark:bg-gray-800"
                          />
                        </div>
                      ))}
                    </div>
                  )}
                  {images.length >= 3 && (
                    <div className="space-y-4">
                      <div className="rounded-lg overflow-hidden border border-gray-200 dark:border-gray-800">
                        <img
                          src={images[0]}
                          alt={`${project.title} - Image 1`}
                          loading="lazy"
                          decoding="async"
                          className="w-full h-48 md:h-56 object-contain bg-gray-50 dark:bg-gray-800"
                        />
                      </div>
                      <div className="grid md:grid-cols-2 gap-4">
                        {images.slice(1).map((img, imgIndex) => (
                          <div key={imgIndex + 1} className="rounded-lg overflow-hidden border border-gray-200 dark:border-gray-800">
                            <img
                              src={img}
                              alt={`${project.title} - Image ${imgIndex + 2}`}
                              loading="lazy"
                              decoding="async"
                              className="w-full h-36 md:h-44 object-contain bg-gray-50 dark:bg-gray-800"
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/** Content */}
              <h3 className="text-xl text-gray-900 dark:text-gray-50 mb-4">{project.title}</h3>

              {(() => {
                const isExpanded = !!expandedProjects[key];
                const isLongDescription = project.description.length > previewLength;
                const displayedText = isExpanded || !isLongDescription
                  ? project.description
                  : getPreviewText(project.description);

                return (
                  <>
                    <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-3 whitespace-pre-line">{displayedText}</p>
                    {isLongDescription && (
                      <button
                        type="button"
                        onClick={() => toggleProjectDescription(key)}
                        className="mb-6 text-sm font-medium text-[#1e3a8a] dark:text-blue-400 hover:underline"
                      >
                        {isExpanded ? "Show less" : "Read more"}
                      </button>
                    )}
                    {!isLongDescription && <div className="mb-6" />}
                  </>
                );
              })()}

              <div className="flex flex-wrap gap-2 mb-6">
                {project.tags.map((tag, tagIndex) => (
                  <span
                    key={tagIndex}
                    className="px-3 py-1 bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 rounded-full text-sm"
                  >
                    {tag}
                  </span>
                ))}
              </div>

              {project.links && project.links.length > 0 && (
                <div className="flex flex-wrap gap-3">
                  {project.links.map((link, linkIndex) => (
                    <a
                      key={linkIndex}
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#1e3a8a] dark:text-blue-400 hover:underline"
                    >
                      {link.label} →
                    </a>
                  ))}
                </div>
              )}
            </div>
        );
      })}
    </div>
  );

  return (
    <section id="projects" className="py-24 bg-gray-50 dark:bg-gray-900/40">
      <div className="max-w-7xl mx-auto px-6">
        <h2 className="text-2xl text-gray-900 dark:text-gray-50 mb-10">Selected projects</h2>

        <div className="mb-16">
          <h3 className="text-lg text-gray-700 dark:text-gray-300 mb-6">Instrumentation &amp; Software</h3>
          {renderProjects(projects.instrumentation, "instrumentation")}
        </div>

        <div>
          <h3 className="text-lg text-gray-700 dark:text-gray-300 mb-6">Academic Projects</h3>
          {renderProjects(projects.academic, "academic")}
        </div>
      </div>
    </section>
  );
}
