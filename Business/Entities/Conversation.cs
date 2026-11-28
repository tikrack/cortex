namespace Business.Entities;

public class Conversation
{
    public Guid Id { get; set; }

    public string Title { get; set; } = "New Chat";

    public string? SessionState { get; set; }

    public DateTime CreatedAt { get; set; }

    public DateTime UpdatedAt { get; set; }

    public ICollection<Message> Messages { get; set; }
        = new List<Message>();
}