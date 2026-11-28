namespace Business.Entities;

public class Conversation : BaseEntity
{
    public Guid Id { get; set; }

    public string Title { get; set; } = "New Chat";

    public string? SessionState { get; set; }
    
    public ICollection<Message> Messages { get; set; }
        = new List<Message>();
}