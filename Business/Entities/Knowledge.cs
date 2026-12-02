using Business.Enums;

namespace Business.Entities;

public class Knowledge : BaseEntity
{
    public string Name { get; set; }
    public string Value { get; set; }

    public KnowledgeType Type { get; set; }
    public KnowledgeStatus Status { get; set; }

    public ICollection<KnowledgeChunk> Chunks { get; set; }
}
