import { useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import TerminalNativePage from "@/components/welcome/terminal-native-page";
import { SignedOutNotice } from "@/components/welcome/signed-out-notice";

const WelcomePage = () => {
  const [searchParams] = useSearchParams();

  useEffect(() => {
    const ic = searchParams.get("ic");
    if (ic) {
      localStorage.setItem("ic", ic);
    }
  }, [searchParams]);

  return (
    <>
      <SignedOutNotice />
      <TerminalNativePage />
    </>
  )
}

export default WelcomePage
