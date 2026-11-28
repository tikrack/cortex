using System.Text.Json;
using Business.Entities;
using Business.Interfaces;
using Data.Services;
using Microsoft.Web.WebView2.WinForms;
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
        
        IConversationService conversationService = new ConversationService();

        Conversation? conversation;
        
        if (isNewQuestion)
        {
            conversation = new Conversation()
            {
                
            };
        }



    }
}