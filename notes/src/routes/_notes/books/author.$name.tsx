import {createFileRoute} from '@tanstack/react-router';
import {Text} from '@passui/react/text';
import {useLibrary} from '@/features/books/library';
import {PublicationCard} from '@/components/books/publication-card';
export const Route=createFileRoute('/_notes/books/author/$name')({staticData:{title:'Author'},component:RouteComponent});
function RouteComponent(){const {name}=Route.useParams();const {data}=useLibrary();const books=data.entries.filter(e=>e.author.toLowerCase()===name.toLowerCase());return <section className="mx-auto flex max-w-5xl flex-col gap-4 px-4 py-5 pb-24 sm:px-6"><Text size="title3" weight="semibold">{name}</Text>{books.length?<div className="books-library-grid">{books.map(entry=><PublicationCard key={entry.id} entry={entry}/>)}</div>:<Text tone="secondary">No books by this author in your library.</Text>}</section>}
