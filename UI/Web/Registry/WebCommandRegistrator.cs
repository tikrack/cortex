using UI.Web.Commands.Knowledge;
using UI.Web.Commands.Question;
using UI.Web.Commands.Settings;

namespace UI.Web.Registry;

public class WebCommandRegistrator
{
    public void Register()
    {
        var registry = WebCommandRegistry.Instance;
        
        registry.Register(new AllSettingsCommand());
        registry.Register(new UpdateSettingValueCommand());
        
        registry.Register(new AllKnowledgeCommand());
        registry.Register(new DeleteKnowledgeCommand());
        registry.Register(new AddKnowledgeCommand());
        
        registry.Register(new AskQuestionCommand());
    }
}