using System.ClientModel;
using System.Text.Json;
using Business.Entities;
using Business.Interfaces;
using Data.Services;
using Microsoft.Agents.AI;
using Microsoft.Extensions.AI;
using Microsoft.Web.WebView2.WinForms;
using OpenAI;
using UI.Web.Contract;

namespace UI.Web.Commands.Question;

public class AskQuestionCommand : IAsyncWebCommand
{
    public string Name => "ask-question";
    
    public async Task ExecuteAsync(JsonElement? data, WebView2? webView)
    {
        bool isNewQuestion = !Guid.TryParse(
            data?.GetProperty("id").GetString(),
            out Guid id
        );
        
        ISettingService settingService = new SettingService();
        var settings = await settingService.GetAll();
        var settingsDictionary = settings.ToDictionary(x => x.Key, x => x.Value);
        
        var client = new OpenAIClient(
            new ApiKeyCredential(settingsDictionary["embedding-model-provider-api-key"]),
            new OpenAIClientOptions
            {
                Endpoint = new Uri(settingsDictionary["embedding-model-provider-base-url"])
            }
        );

        IChatClient chatClient = client
            .GetChatClient(settingsDictionary["embedding-model-name"])
            .AsIChatClient();

        var agent =  chatClient.AsAIAgent(
            name: "Cortex",
            instructions: "You Are Cortex"
        );
        
        IConversationService conversationService = new ConversationService();
        Conversation? conversation;

        AgentSession session;
        
        if (isNewQuestion)
        {
            session = await agent.CreateSessionAsync();
            
            conversation = new Conversation()
            {
                Title = "New Conversation",
                SessionState = (await agent.SerializeSessionAsync(session)).ToString()
            };
        }
    }
}