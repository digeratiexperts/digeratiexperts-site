import { Link } from "wouter";
import { useState } from "react";
import { Container } from "@/components/site/chapters";
import { useSEO } from "@/hooks/useSEO";
import { ResourceFrame } from "./ResourceFrame";

const topics = [
  {
    id: 1,
    title: "Cybersecurity 101 for Small Business",
    description: "Decide which security gaps your team can verify and which need a closer look.",
    article: "arizona-smb-cybersecurity-checklist",
  },
  {
    id: 2,
    title: "HIPAA Compliance Workshop",
    description: "Connect everyday access and device records to questions a compliance reviewer might ask.",
    article: "hipaa-cmmc-nist-cyber-insurance-managed-it-discipline",
  },
  {
    id: 3,
    title: "Ransomware Defense Strategies",
    description: "Trace the role of identity, devices, email and backups in a ransomware incident.",
    article: "multilayer-ransomware-defense-arizona-businesses",
  },
  {
    id: 4,
    title: "Cloud Security Best Practices",
    description: "Check who can reach your cloud copies and how your team would recover them.",
    article: "can-ransomware-encrypt-your-backups",
  },
  {
    id: 5,
    title: "Wire Fraud Prevention for Real Estate",
    description: "Explore the difference between a familiar sender and a verified request to change payment instructions.",
    article: "email-security-more-than-spam-filtering",
  },
  {
    id: 6,
    title: "Employee Security Training Demo",
    description: "Discuss how your team reports an unexpected message and where that report goes.",
    article: "first-24-hours-after-ransomware-attack",
  },
];

const trainingTopics = [
  {
    id: 1,
    title: "Cybersecurity Predictions & Planning",
    summary: "Threat trends and practical planning for Arizona SMBs",
  },
  {
    id: 2,
    title: "Zero Trust Architecture for SMBs",
    summary: "How smaller teams can adopt Zero Trust without enterprise complexity",
  },
  {
    id: 3,
    title: "Compliance Updates That Matter",
    summary: "HIPAA, cyber insurance, and audit-ready controls for growing firms",
  },
];

export default function Videos() {
  useSEO({
    title: "Videos & Learning Topics",
    description:
      "Cybersecurity topic guides from Digerati Experts. This is a topic library — not a live on-demand webinar catalog.",
    canonical: "/resources/videos",
  });

  const [selected, setSelected] = useState(trainingTopics[0]);
  return (
    <ResourceFrame page="Training topics">
      <Container>
        <div className="resource-training">
          <h1>Workshops and reading</h1>
          <p>Choose a team workshop to discuss with us, or use the reading guides below for a self-led session.</p>
          <section aria-label="Request a live workshop" className="training-menu">
            <div role="group" aria-label="Workshop topics">
              {trainingTopics.map(topic => (
                <button key={topic.id} type="button" aria-pressed={selected.id === topic.id} onClick={() => setSelected(topic)}
                  data-testid={`card-upcoming-${topic.id}`}>{topic.title}</button>
              ))}
            </div>
            <div className="training-choice" aria-live="polite">
              <p>By request</p>
              <h2>{selected.title}</h2>
              <p>{selected.summary}</p>
              <Link href="/book" data-testid={`button-register-${selected.id}`}>Discuss this workshop</Link>
              <Link href="/events">View calendar</Link>
            </div>
          </section>
          <h2>Reading guides</h2>
          <p>Each topic opens a related Journal article. No recordings are available here.</p>
          <ul>
            {topics.map(topic => (
              <li key={topic.id} data-testid={`card-video-${topic.id}`}>
                <Link href={`/resources/blog/${topic.article}`} data-testid={`button-related-reading-${topic.id}`}>
                  <h3>{topic.title}</h3><p>{topic.description}</p><span>Read article</span>
                </Link>
              </li>
            ))}
          </ul>
          <p className="resource-ask">Have a different topic in mind? <Link href="/book" data-testid="button-schedule-training">Ask for a custom session</Link></p>
        </div>
      </Container>
    </ResourceFrame>
  );
}
