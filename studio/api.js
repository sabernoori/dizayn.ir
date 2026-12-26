let token;
export async function api(path, body) {
  const file = body instanceof FormData;
  const response = await fetch('/cms/'+path, {
    method: body ? 'POST' : 'GET',
    headers: {Accept:'application/json', ...(token && {'X-CSRF-TOKEN':token}), ...(!file && {'Content-Type':'application/json'})},
    body: file ? body : JSON.stringify(body)
  });
  const result = await response.json();
  if ([401,419].includes(response.status)) location.reload();
  if (!response.ok) throw Error(response.status===429?'لطفاً یک دقیقه بعد دوباره تلاش کنید.':result.message);
  if (result.token) token=result.token;
  return result;
}
