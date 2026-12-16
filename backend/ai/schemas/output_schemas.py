from pydantic import BaseModel,Field

class ChapterOutlineItem(BaseModel):
    order:int = Field(ge=1,description="Chapter sequence numbers")
    title:str = Field(min_length=3,description="Title for this Chapter")
    description:str = Field(min_length=3 , description="Short Description for this Chapter what it is about")
    estimated_pages:int = Field(ge=1,le=6,description="Estimation for the pages needed for this chapter")




class OutlineSchema(BaseModel):
    book_title:str=Field(min_length=3,description="Title for this Book")
    short_description:str =  Field(min_length=3 , description="Short Description for this Bookk what it is about")
    actual_pages:int=Field(ge=1,le=6,description="Estimation for the pages needed for this chapter")


    outline:list[ChapterOutlineItem] = Field(min_length=1)

    @property
    def total_chapters(self)->int:
        return len(self.outline)
    
    
    