using Business.Entities;

namespace Business.Interfaces;

public interface IConversationService
{
    public Task Add(Conversation conversation);
}