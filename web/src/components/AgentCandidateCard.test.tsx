// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import type { AgentCandidate } from "@/lib/nanda-types";
import { AgentCandidateCard } from "./AgentCandidateCard";

afterEach(cleanup);

const candidate = (url: string): AgentCandidate => ({
  identifier: "urn:air:upstream.example:agent:a",
  displayName: "Upstream agent",
  type: "application/a2a-agent-card+json",
  url,
  description: null,
  tags: [],
  provenance: { orgId: "upstream", registryUrl: "https://upstream.example", basis: "federated" },
  score: 0,
});

it.each([
  ["data:text/html,<h1>Sign in</h1>", null],
  ["https://upstream.example/a2a", "https://upstream.example/a2a"],
])("links a candidate url only when it is http(s): %s", (url, href) => {
  render(<AgentCandidateCard candidate={candidate(url)} />);
  expect(screen.getByText(url, { selector: "a" }).getAttribute("href")).toBe(href);
});
