# Nexus Agent Platform

Nexus is a production-grade, multi-user, tool-augmented stateful agent system inspired by LangGraph and modern agent runtimes. It features a robust reasoning engine, role-based access control, and a wide array of integrations.

## 🏗️ Architecture

```text
+-----------------------------------------------------------+
|                      FRONTEND (React)                     |
|  Chat UI | Tool Logs | Approval UI | Platform Menu        |
+---------------------------+-------------------------------+
                            |
                            v
+-----------------------------------------------------------+
|                      BACKEND (Express)                    |
|                                                           |
|  +--------------------+                                   |
|  | Agent Manager      |                                   |
|  | (Session + RBAC)   |                                   |
|  +---------+----------+                                   |
|            |                                              |
|            v                                              |
|  +------------------------+                               |
|  | Reasoning Relay        |  ← Azure OpenAI (Default)     |
|  | (Execution Loop)       |  ← Groq / Gemini (Fallbacks)  |
|  | Plan → Tool → Loop     |                               |
|  +-----------+------------+                               |
|              |                                            |
|   -----------------------------                          |
|   |            |             |                          |
|   v            v             v                          |
| Workspace   State Store   Sub-Agents (Delegation)        |
| (Files)     (DB/Memory)                                  |
|                                                         |
|  +-----------------------------+                         |
|  | Tool Runtime                |                         |
|  | - Auth (RBAC)              |                         |
|  | - Token Scoping            |                         |
|  | - Logging                  |                         |
|  +-------------+--------------+                         |
|                |                                        |
|                v                                        |
|        Tool Gateway / MCP Layer                         |
|                |                                        |
|     --------------------------------------------        |
|     |        |        |        |        |      |        |
|     v        v        v        v        v      v        |
|   GitHub   Slack    CI/CD   WhatsApp  Teams  Weather    |
+-----------------------------------------------------------+
```

## 🚀 Key Features

- **Multi-Model Reasoning**: Defaults to **Azure OpenAI (GPT-4.1)** with seamless fallback to **Groq** and **Gemini**.
- **Role-Based Access Control (RBAC)**: Supports **Viewer**, **Developer**, and **Admin** roles with real-time enforcement.
- **Agent Delegation**: Main agent can spawn specialized **Sub-Agents** (Researcher, Coder, etc.) for complex tasks.
- **Persistent Workspace**: Dedicated file system for each user with support for file/folder uploads and in-app viewing.
- **System Awareness**: Built-in reporting tool (`get_system_report`) for the agent to analyze and summarize its own activities.
- **Human-in-the-Loop**: Sensitive tool executions (like writing files or sending messages) require explicit user approval.

## 🛠️ Setup

1. **Install Dependencies**:
   ```bash
   npm install
   ```

2. **Environment Variables**:
   Create a `.env` file with the following (see `.env.example` for details):
   ```env
   AZURE_OPENAI_API_KEY=...
   AZURE_OPENAI_ENDPOINT=...
   AZURE_OPENAI_DEPLOYMENT=...
   GEMINI_API_KEY=...
   GROQ_API_KEY=...
   ```

3. **Run Development Server**:
   ```bash
   npm run dev
   ```

## 🔧 Tools & Integrations

- **File System**: `read_file`, `write_file`, `list_files`, `search_files`, `upload_files`.
- **Communication**: `slack_send_message`, `whatsapp_send_message`, `teams_send_message`.
- **Development**: `github_read_repo`, `github_create_issue`, `trigger_pipeline`.
- **System**: `get_system_report`, `spawn_sub_agent`, `get_weather`.

## 🎨 UI/UX

- **Platform Menu**: Consolidated dropdown for settings, architecture, and theme management.
- **Theme Support**: Fully responsive Light and Dark modes.
- **Real-time Feedback**: Live tool execution logs and agent "thinking" states via Socket.io.
- **Quick Actions**: Contextual prompt suggestions for rapid task execution.

## ☁️ Deployment

The platform is designed for containerized environments like **Azure Container Apps** or **Google Cloud Run**. Ensure port `3000` is exposed and all required environment variables are configured in your container settings.
