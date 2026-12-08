import { BlogRouteError } from "~/components/ui/BlogRouteError";
"use client";

import { Link, useLoaderData } from "react-router";
import { Navbar } from "~/immigration/components/ui/Navbar";
import { Footer } from "~/immigration/components/ui/footer";
import { normalize, getCoverImageUrl, getCoverImageAlt, type GhostPost } from "~/immigration/lib/ghost-api";
import { loadListing } from "~/lib/blog-loaders.server";
import { ArrowRight, Calendar } from "lucide-react";

export function meta() {
  return [
    { title: "Blog | ProConsulting Immigration" },
    {
      name: "description",
      content: "Updates on visit visas, immigration, and visa appeals. Latest from ProConsulting Immigration.",
    },
  ];
}

export async function loader({request}: {request:Request}) {
  const page=Math.max(1,Math.min(10000,Number.parseInt(new URL(request.url).searchParams.get("page")||"1",10)||1));
  const result = await loadListing("immigration", page, 12, true);
  return { posts: result.docs.map(normalize), page, totalPages:result.totalPages };
}

export default function Blog() {
  const { posts, page, totalPages } = useLoaderData<typeof loader>();

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-white">
        <section className="border-b border-slate-200/80 bg-slate-50/50">
          <div className="max-w-7xl mx-auto px-6 pt-12 pb-10 md:pt-16 md:pb-14">
            <nav className="flex items-center gap-2 text-sm text-slate-500 mb-6" aria-label="Breadcrumb">
              <Link to="/" className="hover:text-[#0B1B3A] transition-colors">Home</Link>
              <span aria-hidden>/</span>
              <span className="text-[#0B1B3A] font-medium">Blog</span>
            </nav>
            <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6">
              <div>
                <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold text-[#0B1B3A] tracking-tight">
                  Blog
                </h1>
                <div className="mt-2 w-16 h-1 rounded-full bg-[#FF4D6D]" />
                <p className="mt-5 text-slate-600 text-lg max-w-2xl">
                  Updates on visit visas, immigration, and visa guidance.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="py-16 md:py-20 bg-white">
          <div className="max-w-7xl mx-auto px-6">
            {posts.length === 0 && (
              <div className="text-center py-20 text-slate-600 rounded-2xl border border-slate-200 bg-slate-50/50 p-8">
                <p>New immigration articles will appear here soon.</p>
                <p className="mt-2 text-sm">Explore our immigration services while you wait.</p>
              </div>
            )}
            {posts.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {posts.map((post) => {
                  const coverUrl = getCoverImageUrl(post);
                  const coverAlt = getCoverImageAlt(post);
                  return (
                    <Link
                      key={post.id}
                      to={`/immigration/blog/${post.slug}`}
                      className="group block rounded-2xl overflow-hidden border border-slate-200/80 bg-white shadow-sm hover:border-[#FF4D6D]/30 hover:shadow-xl transition-all duration-300"
                    >
                      <div className="aspect-video bg-slate-100 overflow-hidden">
                        <img
                          src={coverUrl}
                          alt={coverAlt}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      </div>
                      <div className="p-5 md:p-6">
                        {post.featured===true&&<span className="inline-block mb-2 text-xs font-semibold px-3 py-1.5 rounded-lg bg-[#0B1B3A] text-white">Featured</span>}
                        <div className="flex items-center gap-2 text-sm text-slate-500 mb-2">
                          <Calendar className="w-4 h-4" />
                          {post.published_at
                            ? new Date(post.published_at).toLocaleDateString("en-GB", {
                                day: "numeric",
                                month: "short",
                                year: "numeric",
                              })
                            : ""}
                        </div>
                        <h2 className="text-xl font-bold text-[#0B1B3A] group-hover:text-[#FF4D6D] transition-colors line-clamp-2">
                          {post.title}
                        </h2>
                        {post.excerpt && (
                          <p className="mt-2 text-slate-600 text-sm line-clamp-2 leading-relaxed">{post.excerpt}</p>
                        )}
                        <span className="inline-flex items-center gap-1 mt-4 text-sm font-semibold text-[#FF4D6D]">
                          Read more
                          <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
            {totalPages>1&&<nav aria-label="Blog pagination" className="flex gap-4 mt-8">{page>1&&<Link to={page===2?"/immigration/blog":`?page=${page-1}`}>Previous</Link>}<span>Page {page} of {totalPages}</span>{page<totalPages&&<Link to={`?page=${page+1}`}>Next</Link>}</nav>}
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}

export function ErrorBoundary() { return <BlogRouteError section="immigration"/>; }
