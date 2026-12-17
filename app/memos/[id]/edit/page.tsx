import { Suspense } from "react";
import { Editor } from "../../../_components/editor";

export default function Page({ params }: PageProps<"/memos/[id]/edit">) {
  return <Suspense>{params.then(({ id }) => <Editor id={id} />)}</Suspense>;
}
