export async function getGreeting({ data }: { data: { name: string } }) {
  return { greeting: `Hello, ${data.name}!` };
}
