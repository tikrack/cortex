import { useRoute } from "preact-iso";
import { useState } from "preact/hooks";
import { IconArrowUp, IconSend } from "@tabler/icons-preact";

const HomePage = () => {
  const { params } = useRoute();

  const [conversation, setConversation] = useState({});

  return (
    <>
      <header
        className={
          "h-13 flex items-center justify-between border-b border-gray-100"
        }
      >
        <div></div>
        <div></div>
      </header>
      <section></section>
      <div
        className={
          "absolute bottom-8 right-10 left-10 flex justify-center items-center"
        }
      >
        <form
          action={""}
          className={
            "bg-white shadow-[0px_3px_10px_0px] shadow-gray-100 h-13 max-w-3xl border border-gray-200 w-full rounded-full ps-6 pe-2 flex items-center gap-2"
          }
        >
          <input
            type="text"
            name={"question"}
            placeholder={"Ask Cortex"}
            className={
              "placeholder:font-light h-full font-light focus-visible:outline-0 placeholder:text-[15px] text-[16px] w-full"
            }
          />
          <button
            className={
              "bg-[#40BF95] text-white size-10 rounded-full flex justify-center items-center shrink-0 cursor-pointer active:opacity-90"
            }
          >
            <IconArrowUp width={20} />
          </button>
        </form>
      </div>
    </>
  );
};

export default HomePage;