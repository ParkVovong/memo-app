import { Suspense } from "react";
import { Detail } from "../../_components/detail";

export default function Page({ params }: PageProps<"/memos/[id]">) {
  return <Suspense>{params.then(({ id }) => <Detail id={id} />)}</Suspense>;
}
