using Business.Entities;
using Business.Interfaces;
using Data.Context;

namespace Data.Services;

public class ConversationService : IConversationService
{
    public async Task Add(Conversation conversation)
    {
        var db = new CortexDbContext();

        await db.Conversations.AddAsync(conversation);
        
        await db.SaveChangesAsync();
    }
}