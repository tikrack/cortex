using System.ClientModel;
using System.Text;
using System.Text.Json;
using Business.Entities;
using Business.Interfaces;
using Data.Services;
using Microsoft.Agents.AI;
using Microsoft.Extensions.AI;
using Microsoft.Web.WebView2.WinForms;
using OpenAI;
using OpenAI.Chat;
using UI.Agent.Tools;
using UI.Web.Contract;

namespace UI.Web.Commands.Question;

public class AskQuestionCommand : IAsyncWebCommand
{
    public string Name => "ask-question";
    
    public async Task ExecuteAsync(JsonElement? data, WebView2? webView)
    {
        ISettingService settingService = new SettingService();

        var settings = await settingService.GetAll();
        var settingsDictionary = settings.ToDictionary(x => x.Key, x => x.Value);

        var client = new OpenAIClient(
            new ApiKeyCredential(settingsDictionary["text-model-provider-api-key"]),
            new OpenAIClientOptions
            {
                Endpoint = new Uri(settingsDictionary["text-model-provider-base-url"])
            }
        );

        var chatClient = client.GetChatClient(settingsDictionary["text-model-name"]);

        var tools = new List<AITool>
        {
            AIFunctionFactory.Create(KnowledgeTools.SearchKnowledge)
        };

        AIAgent agent = chatClient.AsAIAgent(
            name: "CortexAssistant",
            instructions: "You are Cortex. Always provide answers based on your own tools; if the answer to a question is not found within your knowledge, do not rely on general knowledge.",
            tools: tools
        );

        var question = data?.GetProperty("question").GetString();

        await foreach (var update in agent.RunStreamingAsync(question!))
        {
            foreach (var content in update.Contents)
            {
                switch (content)
                {
                    case TextContent text:
                        webView.PostSuccess(
                            type: "answer-question",
                            data: new { type = "text", data = text.Text }
                        );
                        break;
                    case FunctionCallContent call:
                        webView.PostSuccess(
                            type: "answer-question",
                            data: new { type = "tool-call", name = call.Name, args = call.Arguments }
                        );
                        break;
                    case FunctionResultContent result:
                        webView.PostSuccess(
                            type: "answer-question",
                            data: new { type = "tool-result", data = result.Result }
                        );
                        break;
                    default:
                        webView.PostSuccess(
                            type: "answer-question",
                            data: new { type = "other", data = content.ToString() }
                        );
                        break;
                }
            }
        }
        
        webView.PostSuccess(
            type: "answer-question",
            data: new { type = "done", data = new object() }
        );
    }
}