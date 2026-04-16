import { z } from "zod";
import { ToolDefinition } from "../registry.js";

export const githubTools: ToolDefinition[] = [
  {
    name: "github_read_repo",
    description: "Read files from a GitHub repository (Mock).",
    parameters: z.object({
      repo: z.string().describe("The repository name (e.g., 'owner/repo')."),
      path: z.string().describe("The path to the file or directory."),
    }),
    execute: async ({ repo, path }, context) => {
      if (!context.tokens?.github) throw new Error("GitHub token not found in context.");
      return `[GITHUB] Using token ${context.tokens.github.slice(0, 4)}... Reading ${path} from ${repo}... Content: "Hello from GitHub!"`;
    },
  },
  {
    name: "github_create_issue",
    description: "Create a new issue in a GitHub repository (Mock).",
    parameters: z.object({
      repo: z.string().describe("The repository name."),
      title: z.string().describe("The title of the issue."),
      body: z.string().describe("The body of the issue."),
    }),
    requiresApproval: true,
    execute: async ({ repo, title }, context) => {
      if (!context.tokens?.github) throw new Error("GitHub token not found in context.");
      return `[GITHUB] Using token ${context.tokens.github.slice(0, 4)}... Issue "${title}" created in ${repo}. ID: #123`;
    },
  },
];

export const slackTools: ToolDefinition[] = [
  {
    name: "slack_send_message",
    description: "Send a message to a Slack channel (Mock).",
    parameters: z.object({
      channel: z.string().describe("The channel ID or name."),
      text: z.string().describe("The message text."),
    }),
    requiresApproval: true,
    execute: async ({ channel, text }, context) => {
      if (!context.tokens?.slack) throw new Error("Slack token not found in context.");
      return `[SLACK] Using token ${context.tokens.slack.slice(0, 4)}... Message sent to ${channel}: "${text}"`;
    },
  },
];

export const cicdTools: ToolDefinition[] = [
  {
    name: "trigger_pipeline",
    description: "Trigger a CI/CD pipeline (Mock).",
    parameters: z.object({
      pipelineId: z.string().describe("The ID of the pipeline."),
      ref: z.string().optional().default("main").describe("The branch or tag ref."),
    }),
    requiresApproval: true,
    execute: async ({ pipelineId, ref }, context) => {
      if (!context.tokens?.cicd) throw new Error("CI/CD token not found in context.");
      return `[CI/CD] Using token ${context.tokens.cicd.slice(0, 4)}... Pipeline ${pipelineId} triggered on ${ref}. Status: Queued`;
    },
  },
];

export const whatsappTools: ToolDefinition[] = [
  {
    name: "whatsapp_send_message",
    description: "Send a WhatsApp message to a specific number (Mock).",
    parameters: z.object({
      phoneNumber: z.string().describe("The recipient's phone number with country code."),
      message: z.string().describe("The message content."),
    }),
    requiresApproval: true,
    execute: async ({ phoneNumber, message }, context) => {
      if (!context.tokens?.whatsapp) throw new Error("WhatsApp API key not found in context.");
      return `[WHATSAPP] Using key ${context.tokens.whatsapp.slice(0, 4)}... Message sent to ${phoneNumber}: "${message}"`;
    },
  },
];

export const teamsTools: ToolDefinition[] = [
  {
    name: "teams_send_message",
    description: "Send a message to a Microsoft Teams channel or chat (Mock).",
    parameters: z.object({
      chatId: z.string().describe("The Teams chat or channel ID."),
      message: z.string().describe("The message content."),
    }),
    requiresApproval: true,
    execute: async ({ chatId, message }, context) => {
      if (!context.tokens?.teams) throw new Error("Teams token not found in context.");
      return `[TEAMS] Using token ${context.tokens.teams.slice(0, 4)}... Message sent to Teams ${chatId}: "${message}"`;
    },
  },
];
