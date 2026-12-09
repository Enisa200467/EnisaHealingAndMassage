import { serverSupabaseServiceRole } from '#supabase/server';
export default defineEventHandler(async (event) => {
  const supabase = serverSupabaseServiceRole(event);
  const query = getQuery(event);
  const page = parseInt(query.page as string) || 1;
  const limit = parseInt(query.limit as string) || 6;
  const offset = (page - 1) * limit;
  // Footer and other teasers only want reviews that have text
  const withText = query.withText === '1';

  try {
    // Get total count
    let countQuery = supabase
      .from('reviews')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'approved');
    if (withText) countQuery = countQuery.not('review', 'is', null);
    const { count } = await countQuery;

    // Get paginated reviews
    let reviewsQuery = supabase
      .from('reviews')
      .select('id, name, treatment, rating, review, source, created_at')
      .eq('status', 'approved');
    if (withText) reviewsQuery = reviewsQuery.not('review', 'is', null);
    const { data: reviews, error } = await reviewsQuery
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) {
      throw createError({
        statusCode: 500,
        statusMessage: error.message,
      });
    }

    return {
      data: {
        reviews: reviews || [],
        total: count || 0,
        page,
        limit,
        hasMore: (count || 0) > offset + limit,
      },
    };
  } catch (error: any) {
    throw createError({
      statusCode: 500,
      statusMessage: 'Fout bij ophalen van reviews',
    });
  }
});
